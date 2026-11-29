/* Aviation Strike: the computer commander. Like in Aviation General it only knows what its own units spot.
   Units hold posts at the objectives and strike at enemies that come close, a reserve counter-attacks lost
   objectives, the artillery fires short missions at spotted groups, and the attack helicopters fly sorties
   from their FARP, which stays where it is. The computer makes no air assaults.                           */
"use strict";

(function (AS) {
  const G = AS.G, U = AS.U;
  const AI = (AS.AI = {});
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  AI.init = function () {
    const S = G.S, side = S.enemy;
    S.ai = { counter: {}, artyT: 10, heliT: 30 };
    for (const u of S.units) {
      if (u.side !== side) continue;
      u.post = u.post || { x: u.x, y: u.y };
      u.ai = true;
      // the tanks and IFVs at Kreuzfeld are the reserve
      const kf = !S.scen.campaign && S.objectives.find((o) => o.name === "Kreuzfeld");
      if (kf && !u.t.men && u.t.armored && !u.t.weapons.some((w) => w.ind) && !u.t.aa && Math.hypot(u.x - kf.x, u.y - kf.y) < 140) u.reserve = true;
      if (u.t.weapons.some((w) => w.ind)) u.fireAtWill = false; // the artillery fires only on missions
    }
  };

  AI.think = function () {
    const S = G.S, side = S.enemy;
    if (!S.ai) AI.init();
    const st = S.ai;
    const foes = [];
    for (const [id] of S.spot[side]) { const e = S.byId.get(id); if (e && e.alive && !e.inside) foes.push(e); }
    const groundFoes = foes.filter((e) => !G.isAir(e));

    // counter-attacks on lost objectives
    for (const o of S.objectives) {
      if (o.side === side || (st.counter[o.name] && S.time < st.counter[o.name])) continue;
      if (o.side !== S.player) continue;
      const res = S.units.filter((u) => u.alive && u.side === side && u.reserve && u.hp > u.t.hp * 0.5 && dist(u, o) < 1100);
      if (res.length >= 2) {
        st.counter[o.name] = S.time + 240;
        for (const u of res) { u.post = { x: o.x + (Math.random() - 0.5) * 60, y: o.y + (Math.random() - 0.5) * 60 }; u.reserve = false; }
        G.groupMove(res, o.x, o.y, true);
      }
    }

    for (const u of S.units) {
      if (!u.alive || u.side !== side || u.inside) continue;
      const T = u.t;
      if (T.heli) { heli(u, foes); continue; }
      if (T.air || T.farp) continue;
      if (T.weapons.some((w) => w.ind)) continue;
      if (u.assault) { assault(u); continue; }
      // infantry digs in at its post
      if (T.men && !u.order && u.dig < 2 && u.digT <= 0 && dist(u, u.post) < 30) { G.order(u, { type: "dig" }); continue; }
      if (T.aa) { if (!u.order && dist(u, u.post) > 40) G.order(u, { type: "move", x: u.post.x, y: u.post.y }); continue; }
      // react to enemies near the post
      let best = null, bd = 1e9;
      for (const e of groundFoes) { const d = dist(e, u.post); if (d < (T.men ? 180 : 320) && d < bd) { bd = d; best = e; } }
      const leash = dist(u, u.post);
      if (best && leash < (T.men ? 100 : 300)) {
        if (!u.order || u.order.type !== "attack" || u.order.target !== best.id) {
          const w = G.bestWeaponFor(u, best);
          if (w && dist(u, best) > w.r * 0.85) G.order(u, { type: "attack", target: best.id });
        }
      } else if (!best && leash > 45 && (!u.order || u.order.type === "attack")) {
        G.order(u, { type: "move", x: u.post.x, y: u.post.y });
      } else if (leash >= (T.men ? 100 : 300) && u.order && u.order.type === "attack") {
        G.order(u, { type: "move", x: u.post.x, y: u.post.y });
      }
    }

    // artillery: short fire missions on the largest spotted group
    st.artyT -= 1;
    if (st.artyT <= 0 && groundFoes.length) {
      let best = null, bn = 0;
      // counter-battery fire first: artillery that the radar has located
      const located = groundFoes.find((e) => e.cb > S.time && e.t.weapons.some((w) => w.ind));
      if (located) { best = located; bn = 99; }
      const arty = S.units.filter((u) => u.alive && u.side === side && u.t.weapons.some((w) => w.ind));
      const reachable = (e) => arty.some((a) => { const w = a.t.weapons.find((x) => x.ind), d = dist(a, e); return d <= w.r && d >= (w.minr || 0); });
      if (best && !reachable(best)) { best = null; bn = 0; }
      for (const e of best ? [] : groundFoes.filter(reachable)) { const n = groundFoes.filter((f) => dist(f, e) < 60).length + (e.t.heli ? 2 : 0) + (e.t.farp ? 2 : 0); if (n > bn) { bn = n; best = e; } }
      if (best) {
        for (const u of arty) { const w = u.t.weapons.find((x) => x.ind), d = dist(u, best); if (d <= w.r && d >= (w.minr || 0)) { G.order(u, { type: "attack", target: best.id }); u.missionEnd = S.time + 22; } }
        st.artyT = 60;
      }
    }
    for (const u of S.units) if (u.alive && u.side === side && u.missionEnd && S.time > u.missionEnd) { u.order = null; u.missionEnd = 0; }
  };

  // defence battles: the enemy attacks in waves; each unit makes for the nearest objective it does not hold yet
  function assault(u) {
    const S = G.S;
    if (S.time < u.wave) { if (u.t.men && !u.order && u.dig < 1) G.order(u, { type: "dig" }); return; }
    if (u.order && u.order.type !== "dig" && S.time < (u.nextLook || 0)) return;
    u.nextLook = S.time + 15 + Math.random() * 10;
    let best = null, bd = 1e9;
    for (const o of S.objectives) { if (o.side === u.side) continue; const d = Math.hypot(o.x - u.x, o.y - u.y); if (d < bd) { bd = d; best = o; } }
    if (!best) {
      // all objectives taken: hunt the nearest enemy that is known
      for (const [id, k] of S.known[u.side]) { const d = Math.hypot(k.x - u.x, k.y - u.y); if (d < bd) { bd = d; best = { x: k.x, y: k.y, r: 30 }; } void id; }
      if (!best) return;
    }
    if (u.order && u.order.type === "move" && Math.hypot(u.order.x - best.x, u.order.y - best.y) < best.r) return;
    const a = Math.random() * U.TAU, r = Math.random() * best.r * 0.7;
    G.order(u, { type: "move", x: best.x + Math.cos(a) * r, y: best.y + Math.sin(a) * r, amove: true });
  }

  // the attack helicopters fly from their FARP against what is spotted, and come back when empty or low on fuel
  function heli(u, foes) {
    const S = G.S, st = S.ai;
    const f = G.nearestFarp(u);
    const fuelOk = u.fuel > u.t.fuel * 0.75, ammoOk = u.t.weapons.every((w, i) => w.am == null || u.ammo[i] >= w.am * 0.6);
    if (u.alt < 0.5) {
      if (!fuelOk || !ammoOk || u.downed) return;
      if (S.time < st.heliT) return;
      const base = f || u;
      let best = null, bs = 0;
      for (const e of foes) {
        if (G.isAir(e) && !e.t.heli) continue;
        const d = dist(e, base);
        if (d > 1500) continue;
        const s = (e.t.heli ? 2 : e.t.armored ? 1.5 : 1) * (e.t.cost || 60) / (1 + d / 800);
        if (s > bs) { bs = s; best = e; }
      }
      if (best) { G.order(u, { type: "attack", target: best.id }); st.heliT = S.time + 60; }
      return;
    }
    if (u.order && u.order.type === "rtb") return;
    if (!u.order || u.order.type !== "attack") {
      // look for the next target close by, otherwise go home
      let best = null, bd = 1e9;
      for (const e of foes) { if (G.isAir(e) && !e.t.heli) continue; const d = dist(e, u); if (d < 700 && d < bd) { bd = d; best = e; } }
      if (best && u.t.weapons.some((w, i) => w.popup && u.ammo[i] >= 1)) G.order(u, { type: "attack", target: best.id });
      else if (f) G.order(u, { type: "rtb" });
    }
  }
})(window.AS);
