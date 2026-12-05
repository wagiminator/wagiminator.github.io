/* Aviation Strike: the battle screen – camera, selection, orders, command bar, specials, minimap, overlays,
   sound by distance, the pause menu and the end of the battle. */
"use strict";

(function (AS) {
  const { U, D, G, Input: I } = AS;
  const M = AS.Map, A = AS.Audio;
  const States = (AS.States = AS.States || {});
  const P = (AS.P = {});
  const TOP = 34, BOT = 150;
  const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  /* ---------- camera ---------- */
  // in the 3D view (render3d.js) the screen and the ground are linked by the 3D camera
  P.toWorld = (sx, sy) => (P.is3d ? AS.R3.toWorld(sx, sy) : { x: P.cam.x + (sx - U.W / 2) / P.cam.z, y: P.cam.y + (sy - U.H / 2) / P.cam.z });
  P.toScreen = (wx, wy) => (P.is3d ? AS.R3.toScreen(wx, wy) : { x: (wx - P.cam.x) * P.cam.z + U.W / 2, y: (wy - P.cam.y) * P.cam.z + U.H / 2 });
  function clampCam() {
    if (P.is3d) { AS.R3.clampCam(P); return; }
    const m = G.S.map, z = P.cam.z;
    P.cam.z = U.clamp(z, 0.45, 4);
    const hw = U.W / 2 / P.cam.z, hh = (U.H - TOP - BOT) / 2 / P.cam.z;
    P.cam.x = U.clamp(P.cam.x, Math.min(hw - 80, m.w / 2), Math.max(m.w - hw + 80, m.w / 2));
    P.cam.y = U.clamp(P.cam.y, Math.min(hh - 60, m.h / 2), Math.max(m.h - hh + 120, m.h / 2));
  }
  P.focus = (x, y) => { P.cam.x = x; P.cam.y = y; clampCam(); };

  /* ---------- selection ---------- */
  P.selected = () => [...P.sel].map((id) => G.byId(id)).filter((u) => u && u.alive && !u.inside && u.side === G.S.player);
  function select(list, add) {
    if (!add) P.sel.clear();
    for (const u of list) P.sel.add(u.id);
    if (list.length) { A.sfx("select"); P.flags.selected = true; for (const u of list) P.flags["sel_" + u.type] = true; }
  }
  function unitAt(wx, wy, side) {
    const S = G.S;
    let best = null, bd = 1e9;
    for (const u of S.units) {
      if (!u.alive || u.inside || u.gone) continue;
      if (side && u.side !== side) continue;
      if (u.side !== S.player && !G.spotted(S.player, u)) continue;
      const r = u.t.men ? 12 : u.t.farp && u.farpState === "deployed" ? 16 : Math.max(6, u.rad * 0.9 + 3);
      let d = Math.hypot(u.x - wx, u.y - wy);
      if (G.isAir(u)) d -= 3; // aircraft lie on top
      if (d < r && d < bd) { bd = d; best = u; }
    }
    return best;
  }

  // the unit under a point of the screen: in 3D by its picture (aircraft are high above their ground point)
  function pickUnit(sx, sy, side) {
    if (P.is3d) return AS.R3.unitAt(sx, sy, side);
    const w = P.toWorld(sx, sy); return unitAt(w.x, w.y, side);
  }

  /* ---------- orders ---------- */
  function orderAt(wx, wy, sx, sy) {
    const S = G.S, sel = P.selected();
    if (!sel.length) return;
    const scr = sx != null && P.is3d;
    const enemy = scr ? pickUnit(sx, sy, S.enemy) : unitAt(wx, wy, S.enemy);
    const own = scr ? pickUnit(sx, sy, S.player) : unitAt(wx, wy, S.player);
    if (P.mode === "amove") { G.groupMove(sel.filter((u) => !u.t.farp || u.farpState === "mobile"), wx, wy, true); P.flags.amove = true; feedback(wx, wy, "#ffd36a"); P.mode = null; A.sfx("order"); voiceAck(); return; }
    if (P.mode === "unload") {
      let n = 0;
      for (const u of sel) if (u.t.cap && u.cargo.length) { G.order(u, { type: "unload", x: wx, y: wy }); n++; }
      if (!n) G.msg("Select a transport helicopter with troops on board.", S.player);
      feedback(wx, wy, "#6ad1ff"); P.mode = null; A.sfx("order"); voiceAck(); return;
    }
    if (P.mode === "land") { for (const u of sel) if (u.t.heli) G.order(u, { type: "land", x: wx, y: wy }); feedback(wx, wy, "#6ad1ff"); P.mode = null; A.sfx("order"); voiceAck(); return; }
    if (enemy) {
      let n = 0;
      for (const u of sel) if (G.bestWeaponFor(u, enemy)) { G.order(u, { type: "attack", target: enemy.id }); n++; if (u.t.weapons.some((w) => w.ind)) P.flags.artyOrder = true; }
      if (n) { P.flags.attack = true; feedback(enemy.x, enemy.y, "#ff5a4a"); A.sfx("order"); voiceAck("fire"); return; }
    }
    if (own && own.t.cap && sel.some((u) => u.t.airmob)) {
      const inf = sel.filter((u) => u.t.airmob).slice(0, own.t.cap - own.cargo.length);
      for (const u of inf) G.order(u, { type: "embark", target: own.id });
      if (inf.length) { feedback(own.x, own.y, "#6ad1ff"); A.sfx("order"); voiceAck(); return; }
    }
    const movers = sel.filter((u) => !(u.t.farp && u.farpState !== "mobile") && !u.downed);
    if (!movers.length) { if (sel.some((u) => u.t.farp)) G.msg("Pack up the FARP first (P).", S.player); return; }
    G.groupMove(movers, wx, wy, false);
    if (movers.filter((u) => !u.t.air).length >= 2) P.flags.groupMove = true;
    if (movers.some((u) => u.t.heli)) P.flags.heliMove = true;
    feedback(wx, wy, "#7dff8a"); A.sfx("order"); voiceAck();
  }
  // the answer of the troops to an order, over the radio in the language of the army (not more often than every 1.5 s)
  function voiceAck(key = "ack") {
    const now = performance.now();
    if (now - (P.vAck || 0) < 1500) return;
    P.vAck = now; A.say(G.S.player, key);
  }
  function onScreen(u) { const p = P.toScreen(u.x, u.y); return p.x > -40 && p.y > 40 && p.x < U.W + 40 && p.y < U.H - 120; }
  // a call of the troops at most every gap seconds (game time) per kind of call
  function voiceGap(k, gap) { const S = G.S; if (S.time - (P.vLast[k] ?? -999) < gap) return false; P.vLast[k] = S.time; return true; }
  function feedback(x, y, col) { P.marks.push({ x, y, col, t: 0 }); }

  P.cmd = function (k) {
    const S = G.S, sel = P.selected();
    switch (k) {
      case "amove": P.mode = P.mode === "amove" ? null : "amove"; break;
      case "stop": for (const u of sel) { G.stop(u); u.order = null; } A.sfx("order"); voiceAck(); break;
      case "hold": { const on = !sel.every((u) => u.holdPos); for (const u of sel) u.holdPos = on; A.sfx("click"); break; }
      case "fire": { const on = !sel.every((u) => u.fireAtWill); for (const u of sel) u.fireAtWill = on; A.sfx("click"); break; }
      case "dig": for (const u of sel) if (u.t.dig) G.order(u, { type: "dig" }); P.flags.dig = true; A.sfx("order"); voiceAck(); break;
      case "land": P.mode = P.mode === "land" ? null : "land"; break;
      case "unload": {
        if (!sel.some((u) => u.t.cap && u.cargo.length)) { G.msg("No troops on board.", S.player); A.sfx("deny"); break; }
        P.mode = P.mode === "unload" ? null : "unload"; break;
      }
      case "rtb": for (const u of sel) if (u.t.heli) G.order(u, { type: "rtb" }); P.flags.rtb = true; A.sfx("order"); voiceAck(); break;
      case "farp": for (const u of sel) if (u.t.farp) { if (G.farpToggle(u)) P.flags.farpToggle = true; else A.sfx("deny"); } break;
    }
  };
  P.special = function (k) {
    const S = G.S, sp = S.specials[k];
    if (sp.cd > 0 || (k === "para" && sp.left <= 0)) { A.sfx("deny"); return; }
    P.mode = P.mode === k ? null : k; A.sfx("click");
  };

  /* ---------- buttons of the command bar ---------- */
  function buttons() {
    const S = G.S, sel = P.selected(), W = U.W, H = U.H, list = [];
    const y0 = H - BOT + 10;
    const add = (label, key, on, opts = {}) => list.push(Object.assign({ label, key, on, size: 14, w: 104, h: 30 }, opts));
    if (sel.length) {
      const ground = sel.some((u) => !u.t.air && !u.t.farp), heli = sel.some((u) => u.t.heli), inf = sel.some((u) => u.t.dig);
      if (ground || heli) add("Attack-move", "A", () => P.cmd("amove"), { active: P.mode === "amove" });
      add("Stop", "S", () => P.cmd("stop"));
      if (ground) add(sel.every((u) => u.holdPos) ? "Hold: on" : "Hold: off", "H", () => P.cmd("hold"), { active: sel.every((u) => u.holdPos) });
      if (sel.some((u) => u.t.weapons.length)) add(sel.every((u) => u.fireAtWill) ? "Fire at will" : "Hold fire", "X", () => P.cmd("fire"), { active: !sel.every((u) => u.fireAtWill) });
      if (inf) {
        const diggers = sel.filter((u) => u.t.dig), busy = diggers.some((u) => u.digT > 0), dug = !busy && diggers.every((u) => u.dig > 0);
        add(busy ? "Digging…" : dug ? "Dug in" : "Dig in", "D", () => P.cmd("dig"), { active: dug || busy });
      }
      if (heli) { add("Land", "L", () => P.cmd("land"), { active: P.mode === "land" }); add("To FARP", "R", () => P.cmd("rtb")); }
      if (sel.some((u) => u.t.cap)) add("Unload", "U", () => P.cmd("unload"), { active: P.mode === "unload" });
      const f = sel.find((u) => u.t.farp);
      if (f) add(f.farpState === "deployed" ? "Pack up" : f.farpState === "mobile" ? "Set up" : f.farpState === "packing" ? "Packing…" : "Setting up…", "P", () => P.cmd("farp"), { disabled: f.farpState === "packing" || f.farpState === "deploying" });
    }
    const x0 = 372, cols = Math.max(2, Math.floor((W - 218 - 180 - x0) / 110));
    list.forEach((b, i) => { b.x = x0 + (i % cols) * 110; b.y = y0 + Math.floor(i / cols) * 36; });
    // specials
    const sp = S.specials, sx = W - 218 - 176;
    const sb = [
      { label: "Paratroopers (" + sp.para.left + ")", key: "", on: () => P.special("para"), disabled: sp.para.left <= 0, active: P.mode === "para" },
      { label: "Attack UAV", key: "", on: () => P.special("uav"), cd: sp.uav.cd / sp.uav.max, disabled: sp.uav.cd > 0, active: P.mode === "uav" },
      { label: "Recon UAV", key: "", on: () => P.special("recon"), cd: sp.recon.cd / sp.recon.max, disabled: sp.recon.cd > 0, active: P.mode === "recon" },
    ];
    sb.forEach((b, i) => Object.assign(b, { x: sx, y: y0 + 18 + i * 36, w: 166, h: 30, size: 14 }));
    list.push(...sb);
    // overlays and helpers above the minimap
    const ox = W - 218;
    const ob = [
      { label: "Go", key: "G", on: () => toggle("go"), active: P.ov.go },
      { label: "Sight", key: "V", on: () => toggle("sight"), active: P.ov.sight },
      { label: "AD", key: "T", on: () => toggle("aa"), active: P.ov.aa },
      { label: "Box", key: "", on: () => { I.boxMode = !I.boxMode; }, active: I.boxMode },
    ];
    ob.forEach((b, i) => Object.assign(b, { x: ox + i * 53, y: H - BOT - 30, w: 50, h: 26, size: 13 }));
    list.push(...ob);
    // top bar
    const tb = [
      { label: "❚❚", key: "", on: () => setSpeed(P.speed ? 0 : 1), active: P.speed === 0, w: 40 },
      { label: "1×", key: "", on: () => setSpeed(1), active: P.speed === 1, w: 40 },
      { label: "2×", key: "", on: () => setSpeed(2), active: P.speed === 2, w: 40 },
      { label: "Menu", key: "", on: () => { P.menu = true; }, w: 64 },
    ];
    if (P.is3d) tb.unshift({ label: "⟲", key: "", on: () => AS.R3.rotate(P, 0.5), w: 32 }, { label: "⟳", key: "", on: () => AS.R3.rotate(P, -0.5), w: 32 });
    let tx = W - 8;
    for (let i = tb.length - 1; i >= 0; i--) { const b = tb[i]; tx -= b.w; Object.assign(b, { x: tx, y: 4, h: 26, size: 14 }); tx -= 4; }
    list.push(...tb);
    if (P.coach) list.push(...AS.Coach.buttons());
    return list;
  }
  function toggle(k) { P.ov[k] = !P.ov[k]; A.sfx("click"); if (P.ov[k]) P.flags["ov_" + k] = true; }
  function setSpeed(s) { P.speed = s; A.sfx("click"); if (s === 0) P.flags.paused = true; }

  /* ---------- the battle state ---------- */
  States.play = {
    enter(arg) {
      if (arg && arg.resume && G.S && P.scen) return;
      P.scen = arg.scen; P.loading = 2;
    },
    start() {
      const S = G.setup(P.scen);
      AS.AI.init();
      P.vLast = {}; A.loadVoice(S.player); A.loadVoice(S.enemy);
      const photo = AS.Assets && AS.Assets.mapPhoto(P.scen.mapId);
      if (P.scen === AS.TUTORIAL && AS.baseTerrain) {
        P.terrain = document.createElement("canvas"); P.terrain.width = AS.baseTerrain.width; P.terrain.height = AS.baseTerrain.height;
        P.terrain.getContext("2d").drawImage(AS.baseTerrain, 0, 0);
        D.photoMap = !!AS.Assets && !!AS.Assets.mapPhoto("tutorial"); P.terrainPhoto = D.photoMap;
      } else { P.terrain = photo ? D.photoTerrain(S.map, photo) : D.renderTerrain(S.map); D.photoMap = false; P.terrainPhoto = !!photo; } // the campaign photos have no bridges: they are drawn
      P.mini = D.thumb(P.terrain, 210, 140);
      P.goMaps = {}; P.tiles = new Map();
      P.fogCv = document.createElement("canvas"); P.fogCv.width = S.fogW; P.fogCv.height = S.fogH;
      P.cam = Object.assign({}, P.scen.camera);
      P.sel = new Set(); P.groups = {}; P.mode = null; P.marks = []; P.ov = { go: false, sight: false, aa: false };
      P.speed = 1; P.acc = 0; P.menu = false; P.flags = {}; P.box = null; P.result = null; P.craterN = 0; P.time = 0;
      P.lastGroupKey = null; P.lastGroupT = 0;
      I.boxMode = false;
      clampCam();
      P.coach = !!P.scen.coach && !!AS.Coach;
      if (P.coach) AS.Coach.start(P);
      P.is3d = false;
      P.setView(AS.R3 && AS.R3.wanted() ? "3d" : "2d");
      A.sfx("turn");
    },
    update(dt) {
      if (P.loading) {
        // the photo map of a campaign battle is loaded when it is needed
        const As = AS.Assets, id = P.scen.mapId;
        if (P.loading === 2 && As && id && id !== "tutorial" && !As.img["map_" + id] && As.files["map_" + id]) {
          if (!P.mapWait) { P.mapWait = performance.now(); As.loadOne("map_" + id); }
          if (!As.img["map_" + id] && !As.failed["map_" + id] && performance.now() - P.mapWait < 25000) return;
        }
        P.mapWait = 0;
        // the 3D view: three.js is loaded the first time it is needed
        const R3 = AS.R3;
        if (P.loading === 2 && R3 && R3.wanted() && !R3.ready && !R3.failed && R3.supported()) {
          if (!R3.loading) R3.load(() => {});
          return;
        }
        if (--P.loading === 0) this.start();
        return;
      }
      const S = G.S;
      P.time += dt; P.frameDt = dt;
      if (P.menu || S.result) { if (S.result && !P.result) finish(); this.menuInput(); return; }
      this.handle(dt);
      // the simulation runs in fixed steps
      if (P.speed > 0) {
        P.acc += dt * P.speed;
        let n = 0;
        while (P.acc >= G.DT && n < 8) { G.step(); P.acc -= G.DT; n++; }
        if (n >= 8) P.acc = 0;
      }
      // events: coach, sounds, alarms
      for (const e of S.events) handleEvent(e);
      if (P.coach) AS.Coach.update(P, S.events);
      S.events.length = 0;
      this.sounds();
      for (const c of S.craters.splice(0)) { D.crater(P.terrain, c.x, c.y, c.r); invalidateTiles(c.x, c.y, c.r * 2 + MARGIN); if (P.is3d) AS.R3.terrainChanged(); }
      if (S.houseChanged) { S.houseChanged = false; if (P.is3d) AS.R3.housesChanged(); }
      // drop dead units from the selection
      for (const id of P.sel) { const u = G.byId(id); if (!u || !u.alive || u.inside) P.sel.delete(id); }
    },
    sounds() {
      const S = G.S;
      const R = 650 / Math.sqrt(P.cam.z);
      for (const s of S.sounds) {
        const d = Math.hypot(s.x - P.cam.x, s.y - P.cam.y);
        const v = Math.pow(U.clamp(1.15 - d / (R * 2.2), 0, 1), 1.6);
        A.sfx(s.name, v);
      }
      S.sounds.length = 0;
      // rotors and engines near the camera
      let rot = 0, eng = 0;
      for (const u of S.units) {
        if (!u.alive || u.inside) continue;
        if (u.side !== S.player && !G.spotted(S.player, u)) continue;
        const d = Math.hypot(u.x - P.cam.x, u.y - P.cam.y), v = U.clamp(1.1 - d / (R * 1.6), 0, 1);
        if (u.t.heli && (u.alt > 0.3 || S.time - (u.rotorT == null ? -99 : u.rotorT) < 40)) rot += v * 0.6;
        else if (!u.t.air && !u.t.men && u.speedNow > 0.5) eng += v * 0.25;
      }
      A.setLoops(rot, eng);
    },
    handle(dt) {
      const S = G.S, m = I.m, W = U.W, H = U.H;
      if (P.is3d) { AS.R3.cameraInput(P, I, dt); AS.R3.setCursor(m.inside && m.y > TOP && m.y < H - BOT ? P.toWorld(m.x, m.y) : null); }
      else this.camera2d(dt);
      this.mouse(dt);
    },
    camera2d(dt) {
      const m = I.m, W = U.W, H = U.H;
      // camera: arrow keys, screen edge, drag, wheel, pinch, right stick
      let sx = 0, sy = 0;
      if (I.held("ArrowLeft")) sx -= 1; if (I.held("ArrowRight")) sx += 1; if (I.held("ArrowUp")) sy -= 1; if (I.held("ArrowDown")) sy += 1;
      sx += I.pad.rx; sy += I.pad.ry;
      if (!I.touch && m.inside && I.lastDevice === "mouse" && !m.ldown) { if (m.x < 4) sx -= 1; if (m.x > W - 4) sx += 1; if (m.y < 3) sy -= 1; if (m.y > H - 3) sy += 1; }
      const sp = 700 / P.cam.z;
      P.cam.x += sx * sp * dt; P.cam.y += sy * sp * dt;
      if (m.panX || m.panY) { P.cam.x -= m.panX / P.cam.z; P.cam.y -= m.panY / P.cam.z; P.flags.cam = (P.flags.cam || 0) + Math.abs(m.panX) + Math.abs(m.panY); }
      if (sx || sy) P.flags.cam = (P.flags.cam || 0) + 10;
      let zf = 1;
      if (m.wheel) zf *= Math.pow(0.88, m.wheel);
      if (m.pinch !== 1) zf *= m.pinch;
      if (I.key("Equal") || I.key("NumpadAdd") || I.padHit(5)) zf *= 1.25;
      if (I.key("Minus") || I.key("NumpadSubtract") || I.padHit(4)) zf /= 1.25;
      if (zf !== 1) {
        const before = P.toWorld(m.x, m.y);
        P.cam.z *= zf; clampCam();
        const after = P.toWorld(m.x, m.y);
        if (m.wheel || m.pinch !== 1) { P.cam.x += before.x - after.x; P.cam.y += before.y - after.y; }
        P.flags.cam = (P.flags.cam || 0) + 60;
      }
      clampCam();
    },
    mouse() {
      const S = G.S, m = I.m, H = U.H;
      // buttons
      const btns = buttons();
      P.btns = btns;
      const overHud = (x, y) => y < TOP || y > H - BOT || btns.some((b) => inRect(x, y, b)) || inRect(x, y, miniRect()) || (P.coach && AS.Coach.over(x, y));
      if (m.lpress) {
        P.pressHud = overHud(m.x, m.y);
        const mr = miniRect();
        if (inRect(m.x, m.y, mr)) P.miniDrag = true;
        if (!P.pressHud) P.box = { x0: m.x, y0: m.y };
      }
      if (P.miniDrag && m.ldown) { const mr = miniRect(); P.focus(((m.x - mr.x) / mr.w) * S.map.w, ((m.y - mr.y) / mr.h) * S.map.h); }
      if (m.lrelease) {
        if (P.miniDrag) P.miniDrag = false;
        else if (P.pressHud) {
          for (const b of btns) if (inRect(m.x, m.y, b) && !b.disabled) { b.on(); break; }
        } else if (P.box) {
          const dist = Math.abs(m.x - P.box.x0) + Math.abs(m.y - P.box.y0);
          if (dist < 8 || (I.touch && !I.boxMode)) {
            if (dist < 8) this.click(m.x, m.y);
          } else this.boxSelect(P.box.x0, P.box.y0, m.x, m.y);
        }
        P.box = null; P.pressHud = false;
      }
      if (m.rrelease && m.rdist < 8) {
        const mr = miniRect();
        if (P.mode) { P.mode = null; }
        else if (inRect(m.x, m.y, mr)) orderAt(((m.x - mr.x) / mr.w) * S.map.w, ((m.y - mr.y) / mr.h) * S.map.h);
        else if (!overHud(m.x, m.y)) { const w = P.toWorld(m.x, m.y); orderAt(w.x, w.y, m.x, m.y); }
      }

      // keys
      const sel = P.selected();
      for (let d = 1; d <= 9; d++) {
        if (!I.key("Digit" + d)) continue;
        if (I.ctrl) { P.groups[d] = sel.map((u) => u.id); A.sfx("click"); }
        else {
          const g = (P.groups[d] || []).map((id) => G.byId(id)).filter((u) => u && u.alive && !u.inside);
          if (g.length) {
            if (P.lastGroupKey === d && P.time - P.lastGroupT < 0.4) P.focus(g[0].x, g[0].y);
            select(g, I.shift); P.lastGroupKey = d; P.lastGroupT = P.time;
          }
        }
      }
      if (I.key("KeyA")) P.cmd("amove");
      if (I.key("KeyS")) P.cmd("stop");
      if (I.key("KeyH")) P.cmd("hold");
      if (I.key("KeyX")) P.cmd("fire");
      if (I.key("KeyD")) P.cmd("dig");
      if (I.key("KeyL")) P.cmd("land");
      if (I.key("KeyU")) P.cmd("unload");
      if (I.key("KeyR")) P.cmd("rtb");
      if (I.key("KeyP")) P.cmd("farp");
      if (I.key("KeyG")) toggle("go");
      if (I.key("KeyV")) toggle("sight");
      if (I.key("KeyT")) toggle("aa");
      if (I.key("Space") || I.padHit(9)) setSpeed(P.speed ? 0 : 1);
      if (I.key("Tab")) { const own = S.units.filter((u) => u.alive && !u.inside && u.side === S.player && !u.t.plane && !u.t.drone && !u.t.uav); if (own.length) { P.tabI = ((P.tabI || 0) + 1) % own.length; select([own[P.tabI]]); P.focus(own[P.tabI].x, own[P.tabI].y); } }
      if (I.key("Escape") || I.padHit(8)) { if (P.mode) P.mode = null; else if (P.sel.size) P.sel.clear(); else P.menu = true; }
      if (I.key("F1") && P.coach) AS.Coach.toggle();
    },
    click(sx, sy) {
      const S = G.S, w = P.toWorld(sx, sy), m = I.m;
      if (P.mode === "para" || P.mode === "recon") {
        if (G.special(P.mode, w.x, w.y)) { P.flags[P.mode] = true; feedback(w.x, w.y, "#6ad1ff"); A.sfx("order"); voiceAck(); } P.mode = null; return;
      }
      if (P.mode === "uav") {
        const e = pickUnit(sx, sy, S.enemy);
        if (!e) { G.msg("Click a spotted enemy for the attack UAVs.", S.player); A.sfx("deny"); return; }
        if (G.special("uav", w.x, w.y, e)) { P.flags.uav = true; feedback(e.x, e.y, "#ff5a4a"); A.sfx("order"); voiceAck("fire"); }
        P.mode = null; return;
      }
      if (P.mode) { orderAt(w.x, w.y, sx, sy); return; }
      const own = pickUnit(sx, sy, S.player);
      if (own) {
        // touch: tapping a transport with infantry selected boards it
        if (I.touch && own.t.cap && P.selected().some((u) => u.t.airmob) && !P.sel.has(own.id)) { orderAt(w.x, w.y, sx, sy); return; }
        if (m.dbl) {
          const same = S.units.filter((u) => u.alive && !u.inside && u.side === S.player && u.type === own.type && inView(u));
          select(same, I.shift);
        } else if (I.shift && P.sel.has(own.id)) P.sel.delete(own.id);
        else select([own], I.shift);
        return;
      }
      // touch: tapping the ground or an enemy gives an order
      if (I.touch && P.sel.size) { orderAt(w.x, w.y, sx, sy); return; }
      const enemy = pickUnit(sx, sy, S.enemy);
      if (enemy) { P.info = enemy.id; return; }
      if (!I.shift) P.sel.clear();
      P.info = null;
    },
    boxSelect(x0, y0, x1, y1) {
      const S = G.S, a = P.toWorld(Math.min(x0, x1), Math.min(y0, y1)), b = P.toWorld(Math.max(x0, x1), Math.max(y0, y1));
      const bx0 = Math.min(x0, x1), bx1 = Math.max(x0, x1), by0 = Math.min(y0, y1), by1 = Math.max(y0, y1);
      const inBox = P.is3d ? (u) => { const p = AS.R3.unitScreen(u); return p.front && p.x >= bx0 && p.x <= bx1 && p.y >= by0 && p.y <= by1; } : (u) => u.x >= a.x && u.x <= b.x && u.y >= a.y && u.y <= b.y;
      const list = S.units.filter((u) => u.alive && !u.inside && u.side === S.player && !u.t.plane && !u.t.drone && !u.t.uav && inBox(u));
      if (list.length) { select(list, I.shift); if (list.length >= 2) P.flags.box = true; }
      else if (!I.shift) P.sel.clear();
    },
    menuInput() {
      const m = I.m;
      const items = P.result ? resultItems() : menuItems();
      P.menuItems = items;
      if (m.lrelease) for (const b of items) if (inRect(m.x, m.y, b)) { A.sfx("click"); b.on(); return; }
      if (I.key("Escape") && !P.result) P.menu = false;
      if (I.key("Enter") && items[0]) items[0].on();
    },
    draw(c) {
      if (P.loading) {
        c.fillStyle = "#0e1216"; c.fillRect(0, 0, U.W, U.H);
        D.text(c, "Preparing the battlefield…", U.W / 2, U.H / 2, 26, "#e8edf2", "center", 700);
        return;
      }
      if (P.is3d) drawWorld3D(c); else drawWorld(c);
      drawHud(c);
      if (P.menu || P.result) drawMenu(c);
    },
  };
  function inView(u) { const s = P.toScreen(u.x, u.y); return s.x > -40 && s.x < U.W + 40 && s.y > -40 && s.y < U.H + 40; }
  function miniRect() { return { x: U.W - 218, y: U.H - BOT + 6, w: 210, h: 140 }; }

  function handleEvent(e) {
    const S = G.S;
    switch (e.type) {
      case "capture":
        A.sfx(e.side === S.player ? "capture" : "lost");
        // own troops report over the radio; the enemy shouts when he is thrown out
        if (e.side === S.player) { A.say(S.player, Math.random() < 0.5 ? "taken" : "won", { force: true }); setTimeout(() => A.say(S.enemy, "lost", { radio: false, vol: 0.55 }), 2600); }
        else A.say(S.player, "lost", { force: true });
        break;
      case "underFire": {
        const u = G.byId(e.id); if (u && u.t.heli) A.sfx("alarm");
        if (u && voiceGap("contact", 40)) A.say(S.player, "contact");
        break;
      }
      case "kill": {
        const u = G.byId(e.id); if (!u) break;
        if (u.side === S.player) {
          if (u.t.heli) A.sfx("alarm");
          if (u.t.men && onScreen(u) && Math.random() < 0.6 && voiceGap("dying", 15)) A.say(S.player, "dying", { radio: false, vol: 0.8 });
          else if (voiceGap("losses", 30)) A.say(S.player, "losses");
        } else if (u.t.men && onScreen(u) && Math.random() < 0.5 && voiceGap("enemyDying", 12)) A.say(S.enemy, "dying", { radio: false, vol: 0.6 });
        break;
      }
      case "fire": {
        // enemy infantry under fire on the screen calls out in its own language
        const t = G.byId(e.target), sh = G.byId(e.id);
        if (t && sh && sh.side === S.player && t.t.men && onScreen(t) && Math.random() < 0.25 && voiceGap("enemyContact", 45)) A.say(S.enemy, "contact", { radio: false, vol: 0.55 });
        break;
      }
      case "end": A.sfx(e.win ? "win" : "lose"); if (e.win) setTimeout(() => A.say(S.player, "won", { force: true }), 1200); break;
      case "located": {
        const u = G.byId(e.id); if (!u) break;
        const key = e.side === S.player ? "cbOwn" : "cbEnemy";
        if (S.time - (P[key] || -99) < 25) break;
        P[key] = S.time;
        if (e.side === S.player) { G.msg("Enemy counter-battery radar has located our " + u.t.name + " – change position.", S.player); A.sfx("alarm"); }
        else { G.msg("Counter-battery radar: enemy " + u.t.name + " located.", S.player); A.sfx("flag"); }
        break;
      }
    }
  }

  /* ---------- the end of the battle ---------- */
  function finish() {
    const S = G.S, win = S.result === "win";
    const prog = AS.Store.get("progress", { tut: false });
    P.result = { win, first: win && !prog.tut, time: S.time };
    if (win) { prog.tut = true; AS.Store.set("progress", prog); }
    // veterans for the campaign: every unit keeps its experience points
    // the survivors and their experience (carried into the campaign later)
    P.result.vets = S.units.filter((u) => u.side === S.player && (u.alive || u.inside) && !u.t.plane && !u.t.drone && !u.t.uav && !u.t.farp).map((u) => ({ type: u.type, xp: u.xp, lvl: G.level(u) }));
    const sc = P.scen;
    if (sc.campaign) {
      P.result.first = false;
      const st = AS.Campaign.finish(sc.campaign, sc.battle, win, P.result.vets);
      P.result.campaign = { next: win && sc.battle + 1 < AS.Campaign.BATTLES[sc.campaign].length, done: win && sc.battle + 1 >= AS.Campaign.BATTLES[sc.campaign].length, carry: win ? st.core.length : 0 };
    } else if (win) AS.Store.set("veterans", { [S.player]: P.result.vets });
  }
  function resultItems() {
    const W = U.W, H = U.H, sc = P.scen, rc = P.result && P.result.campaign;
    if (sc.campaign) return [
      { label: rc && rc.next ? "Next battle" : rc && rc.done ? "Campaign overview" : "Campaign overview", on: () => AS.Main.setState("campaign", { army: sc.campaign }), x: W / 2 - 210, y: H / 2 + 170, w: 200, h: 38 },
      P.result.win ? { label: "Main menu", on: () => AS.Main.setState("title"), x: W / 2 + 10, y: H / 2 + 170, w: 200, h: 38 }
        : { label: "Try again", on: () => AS.Main.setState("play", { scen: AS.Campaign.scenario(sc.campaign, sc.battle) }), x: W / 2 + 10, y: H / 2 + 170, w: 200, h: 38 },
    ];
    return [
      { label: "Main menu", on: () => AS.Main.setState("title"), x: W / 2 - 210, y: H / 2 + 170, w: 200, h: 38 },
      { label: "Play again", on: () => AS.Main.setState("play", { scen: P.scen }), x: W / 2 + 10, y: H / 2 + 170, w: 200, h: 38 },
    ];
  }
  function menuItems() {
    const W = U.W, H = U.H, x = W / 2 - 130;
    const its = [
      { label: "Resume", on: () => { P.menu = false; } },
      { label: "Restart battle", on: () => AS.Main.setState("play", { scen: P.scen }) },
      { label: "How to play", on: () => AS.Main.setState("help", { back: "play" }) },
      { label: "Database", on: () => AS.Main.setState("database", { back: "play", nat: G.S.player }) },
      { label: (A.muted ? "Sound: off" : "Sound: on") + " (M)", on: () => A.toggleMute() },
      { label: "Voices: " + (A.voices ? "on" : "off"), on: () => A.toggleVoices() },
      { label: P.is3d ? "View: 3D (switch to 2D)" : AS.R3 && AS.R3.supported() ? "View: 2D (switch to 3D)" : "View: 2D (no WebGL 2)", on: () => P.setView(P.is3d ? "2d" : "3d", true) },
      { label: AS.R3 ? AS.R3.gfxLabel() : "Graphics", disabled: !P.is3d, on: () => AS.R3.cycleGfx() },
      { label: "Main menu", on: () => AS.Main.setState("title") },
    ];
    its.forEach((b, i) => Object.assign(b, { x, y: H / 2 - 156 + i * 42, w: 260, h: 36 }));
    return its;
  }
  function drawMenu(c) {
    const W = U.W, H = U.H, S = G.S;
    c.fillStyle = "rgba(8,10,12,0.6)"; c.fillRect(0, 0, W, H);
    if (P.result) {
      const r = P.result;
      D.panel(c, W / 2 - 300, H / 2 - 230, 600, 460, 0.92);
      D.text(c, r.win ? "VICTORY" : "DEFEAT", W / 2, H / 2 - 190, 44, r.win ? "#ffd36a" : "#ff6a5a", "center", 900, D.LOGO);
      D.text(c, r.win ? (S.why || P.scen.title + ": all objectives taken.") : S.why || "The battle is lost.", W / 2, H / 2 - 145, 19, "#e8edf2", "center", 700);
      const rows = [["Battle time", U.fmtTime(r.time)], ["Enemy units destroyed", S.stats.kills], ["Own losses", S.stats.losses], ["Objectives held", S.objectives.filter((o) => o.side === S.player).length + " of " + S.objectives.length]];
      rows.forEach((rw, i) => { D.text(c, rw[0], W / 2 - 200, H / 2 - 100 + i * 26, 17, "#c9d2da", "left", 600); D.text(c, String(rw[1]), W / 2 + 200, H / 2 - 100 + i * 26, 17, "#fff", "right", 700); });
      // veterans
      const vets = r.vets.filter((v) => v.lvl > 0).sort((a, b) => b.xp - a.xp).slice(0, 6);
      D.text(c, vets.length ? "Veterans (they keep their experience in the campaign):" : "No unit gained a star in this battle.", W / 2 - 200, H / 2 + 12, 16, "#c9d2da", "left", 600);
      vets.forEach((v, i) => { D.text(c, AS.TYPES[v.type].name, W / 2 - 180 + (i % 2) * 210, H / 2 + 40 + Math.floor(i / 2) * 24, 15, "#fff", "left", 600); D.text(c, "★".repeat(v.lvl), W / 2 - 20 + (i % 2) * 210, H / 2 + 40 + Math.floor(i / 2) * 24, 15, "#ffd36a", "right", 700); });
      if (r.first) D.text(c, "The four campaigns are unlocked.", W / 2, H / 2 + 128, 18, "#7dff8a", "center", 700);
      if (r.campaign && r.win) D.text(c, r.campaign.done ? "The campaign is won – congratulations!" : r.campaign.carry + " units carry over into the next battle (+" + AS.Campaign.SURVIVE_XP + " experience each).", W / 2, H / 2 + 128, 17, "#7dff8a", "center", 700);
      if (r.campaign && !r.win) D.text(c, "The battle can be fought again with the same forces.", W / 2, H / 2 + 128, 17, "#ffd36a", "center", 700);
    } else {
      D.panel(c, W / 2 - 160, H / 2 - 208, 320, 430, 0.92);
      D.text(c, "PAUSED", W / 2, H / 2 - 183, 26, "#ffd36a", "center", 900, D.LOGO);
    }
    for (const b of P.menuItems || []) D.button(c, b, inRect(I.m.x, I.m.y, b));
  }

  /* ---------- sharper terrain when zoomed in ----------
     The terrain picture has 1.5 px per metre. Zoomed in, the visible part is enlarged in tiles of 128 m to
     3 or 6 px per metre with high-quality smoothing and an unsharp mask (SVG convolution filter), and kept in a
     small cache. Craters invalidate the tiles they touch. */
  const TILE = 128, MARGIN = 3;
  let sharpOk = null;
  function sharpFilter(c, soft) {
    if (sharpOk === null) {
      sharpOk = typeof document !== "undefined" && "filter" in c;
      if (sharpOk && !document.getElementById("as-sharpen")) {
        const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
        svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.style.position = "absolute";
        svg.innerHTML = '<filter id="as-sharpen" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="-0.1 -0.6 -0.1 -0.6 3.8 -0.6 -0.1 -0.6 -0.1"/></filter>' +
          '<filter id="as-sharpen1" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="0 -0.3 0 -0.3 2.2 -0.3 0 -0.3 0"/></filter>';
        document.body.appendChild(svg);
      }
    }
    return sharpOk ? (soft ? "url(#as-sharpen1)" : "url(#as-sharpen)") : "none";
  }
  function terrainTile(tx, ty, lv) {
    const key = lv + ":" + tx + ":" + ty;
    let t = P.tiles.get(key);
    if (t) { P.tiles.delete(key); P.tiles.set(key, t); return t; } // most recently used last
    if (P.tileBudget <= 0) return null;
    P.tileBudget--;
    const m = G.S.map, R = D.RES, x0 = tx * TILE, y0 = ty * TILE;
    const cv = document.createElement("canvas"); cv.width = cv.height = TILE * lv;
    const c = cv.getContext("2d");
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    // first a smooth enlargement, then the unsharp mask on top of it
    const sx = Math.max(0, x0 - MARGIN), sy = Math.max(0, y0 - MARGIN), ex = Math.min(m.w, x0 + TILE + MARGIN), ey = Math.min(m.h, y0 + TILE + MARGIN);
    // enlarge in steps of two (smoother than one big bilinear step), sharpening a little after each step
    let src = P.terrain, sr = [sx * R, sy * R, (ex - sx) * R, (ey - sy) * R], res = R, tmp = null;
    while (res < lv - 0.01) {
      res = Math.min(lv, res * 2);
      tmp = document.createElement("canvas"); tmp.width = Math.ceil((ex - sx) * res); tmp.height = Math.ceil((ey - sy) * res);
      const tc = tmp.getContext("2d"); tc.imageSmoothingEnabled = true; tc.imageSmoothingQuality = "high";
      if (res < lv) tc.filter = sharpFilter(tc, true);
      tc.drawImage(src, sr[0], sr[1], sr[2], sr[3], 0, 0, tmp.width, tmp.height);
      src = tmp; sr = [0, 0, tmp.width, tmp.height];
    }
    c.filter = sharpFilter(c);
    c.drawImage(tmp, (sx - x0) * lv, (sy - y0) * lv);
    c.filter = "none";
    t = { cv, x0, y0 };
    P.tiles.set(key, t);
    while (P.tiles.size > 60) P.tiles.delete(P.tiles.keys().next().value);
    return t;
  }
  function invalidateTiles(x, y, r) {
    for (const [k, t] of P.tiles) if (x + r > t.x0 && x - r < t.x0 + TILE && y + r > t.y0 && y - r < t.y0 + TILE) P.tiles.delete(k);
  }
  function drawTerrain(c, x0, y0, x1, y1) {
    const R = D.RES, dev = P.cam.z * (U.pxScale || 1);
    const lv = dev <= R * 1.25 ? 0 : dev <= 3.6 ? 3 : 6;
    if (!lv) { c.drawImage(P.terrain, x0 * R, y0 * R, (x1 - x0) * R, (y1 - y0) * R, x0, y0, x1 - x0, y1 - y0); return; }
    P.tileBudget = 4;
    for (let ty = Math.floor(y0 / TILE); ty * TILE < y1; ty++) for (let tx = Math.floor(x0 / TILE); tx * TILE < x1; tx++) {
      const t = terrainTile(tx, ty, lv);
      const w = Math.min(TILE, G.S.map.w - tx * TILE), h = Math.min(TILE, G.S.map.h - ty * TILE);
      if (t) c.drawImage(t.cv, 0, 0, w * lv, h * lv, tx * TILE, ty * TILE, w, h);
      else c.drawImage(P.terrain, tx * TILE * R, ty * TILE * R, w * R, h * R, tx * TILE, ty * TILE, w, h);
    }
  }

  /* ---------- drawing the world ---------- */
  function drawWorld(c) {
    const S = G.S, m = S.map, z = P.cam.z, W = U.W, H = U.H, time = S.time;
    c.fillStyle = "#1a1f17"; c.fillRect(0, 0, W, H);
    c.save();
    c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-P.cam.x, -P.cam.y);
    const v0 = P.toWorld(0, 0), v1 = P.toWorld(W, H);
    const x0 = Math.max(0, v0.x), y0 = Math.max(0, v0.y), x1 = Math.min(m.w, v1.x), y1 = Math.min(m.h, v1.y);
    const R = D.RES;
    c.imageSmoothingEnabled = true;
    if (x1 > x0 && y1 > y0) { if (P.sharp === false) c.drawImage(P.terrain, x0 * R, y0 * R, (x1 - x0) * R, (y1 - y0) * R, x0, y0, x1 - x0, y1 - y0); else drawTerrain(c, x0, y0, x1, y1); }
    const vis = (x, y, r = 30) => x > v0.x - r && x < v1.x + r && y > v0.y - r && y < v1.y + r;
    // Go / No Go overlay
    if (P.ov.go) {
      const s = P.selected().find((u) => !u.t.air), mob = s ? s.t.mob : "track";
      if (!P.goMaps[mob]) P.goMaps[mob] = D.goMap(m, mob);
      c.imageSmoothingEnabled = false; c.globalAlpha = 0.6; c.drawImage(P.goMaps[mob], 0, 0, m.w, m.h); c.globalAlpha = 1; c.imageSmoothingEnabled = true;
    }
    // objectives
    for (const o of S.objectives) {
      const col = o.side === S.player ? D.SIDE[S.player] : D.SIDE[S.enemy];
      c.strokeStyle = col; c.globalAlpha = 0.75; c.lineWidth = 2.5 / z; c.setLineDash([10 / z, 7 / z]);
      c.beginPath(); c.arc(o.x, o.y, o.r, 0, U.TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      if (o.prog > 0 && o.taker) { c.strokeStyle = D.SIDE[o.taker]; c.lineWidth = 5 / z; c.beginPath(); c.arc(o.x, o.y, o.r, -Math.PI / 2, -Math.PI / 2 + U.TAU * o.prog); c.stroke(); }
    }
    for (const b of m.bridges) if (vis(b.x, b.y, 40)) D.drawBridge(c, b);
    for (const w of S.wrecks) if (vis(w.x, w.y) && !w.air) D.drawWreck(c, w, time);
    for (const h of m.houses) if (vis(h.x, h.y, 20)) D.drawHouse(c, h);
    // team plates and selection rings under the ground units
    const shown = S.units.filter((u) => u.alive && !u.inside && !u.gone && (u.side === S.player || G.spotted(S.player, u)) && vis(u.x, u.y, 60));
    const ground = shown.filter((u) => !(u.t.air && u.alt > 0.3)), air = shown.filter((u) => u.t.air && u.alt > 0.3);
    for (const u of ground) plate(c, u, z);
    for (const u of ground) D.drawUnit(c, u, { time, sel: P.sel.has(u.id) });
    for (const w of S.wrecks) if (vis(w.x, w.y) && w.air) D.drawWreck(c, w, time);
    // fog of war
    updateFogCv();
    c.imageSmoothingEnabled = true; c.drawImage(P.fogCv, 0, 0, S.fogW * 32, S.fogH * 32);
    // remembered positions of enemies that are out of sight
    for (const [id, k] of S.known[S.player]) {
      if (G.spotted(S.player, { id })) continue;
      const age = time - k.t; if (age > 45 || !vis(k.x, k.y)) continue;
      c.strokeStyle = `rgba(255,90,74,${0.65 * (1 - age / 45)})`; c.lineWidth = 1.5 / z;
      const r = 7; c.beginPath(); c.moveTo(k.x - r, k.y - r); c.lineTo(k.x + r, k.y + r); c.moveTo(k.x + r, k.y - r); c.lineTo(k.x - r, k.y + r); c.stroke();
    }
    for (const u of air) plate(c, u, z);
    for (const u of air) D.drawUnit(c, u, { time, sel: P.sel.has(u.id) });
    for (const p of S.proj) if (vis(p.x, p.y)) D.drawProjectile(c, p);
    const dt = P.speed ? 1 / 60 * P.speed : 0;
    for (const f of S.fx) D.drawFx(c, f, dt);
    S.fx = S.fx.filter((f) => !f.dead);
    // overlays: air defence reach, sight, orders
    if (P.ov.aa) {
      for (const [, k] of S.known[S.player]) {
        if (!k.aa) continue;
        const T = AS.TYPES[k.type], r = Math.max(...T.weapons.filter((w) => w.air1).map((w) => w.r), 0);
        if (!r) continue;
        c.fillStyle = "rgba(255,60,40,0.035)"; c.strokeStyle = "rgba(255,80,60,0.6)"; c.lineWidth = 1.5 / z;
        c.beginPath(); c.arc(k.x, k.y, r, 0, U.TAU); c.fill(); c.stroke();
        // reach against helicopters in low-level flight
        c.fillStyle = "rgba(255,60,40,0.05)"; c.setLineDash([8 / z, 6 / z]);
        c.beginPath(); c.arc(k.x, k.y, r * AS.LOWLEVEL_F, 0, U.TAU); c.fill(); c.stroke(); c.setLineDash([]);
      }
    }
    const sel = P.selected();
    // sight (white, dashed) and weapon ranges (yellow: ground, blue: air) of the selected units, labelled with the real ranges
    if (P.ov.sight) {
      const labels = new Set();
      const ring = (u, r, col, dash, label) => {
        c.strokeStyle = col; c.lineWidth = 1.3 / z; c.setLineDash(dash ? [6 / z, 6 / z] : []);
        c.beginPath(); c.arc(u.x, u.y, r, 0, U.TAU); c.stroke(); c.setLineDash([]);
        const key = u.type + label;
        if (label && !labels.has(key) && labels.size < 12) {
          labels.add(key);
          c.save(); c.translate(u.x, u.y - r); c.scale(1 / z, 1 / z); D.text(c, label, 0, -7, 12, col, "center", 700); c.restore();
        }
      };
      for (const u of sel) {
        ring(u, u.t.sight, "rgba(255,255,255,0.55)", true, "Sight");
        if (u.t.airSight) ring(u, u.t.airSight, "rgba(160,200,255,0.5)", true, "Air sight");
        for (const w of u.t.weapons) {
          const col = w.air1 ? "rgba(106,209,255,0.8)" : "rgba(255,211,106,0.8)";
          // the label names the real range; the circle shows the shortened range of the game
          const real = AS.realRange(u.type, w);
          ring(u, w.r, col, false, w.name + (real ? " · " + real : ""));
          if (w.minr) ring(u, w.minr, "rgba(255,140,90,0.6)", true, "min");
        }
      }
    }
    for (const u of sel) {
      const o = u.order;
      if (!o) continue;
      let tx = o.x, ty = o.y, col = o.amove ? "rgba(255,211,106,0.7)" : "rgba(125,255,138,0.6)";
      if (o.type === "attack" || o.type === "embark") { const t = G.byId(o.target); if (!t) continue; tx = t.x; ty = t.y; col = o.type === "attack" ? "rgba(255,90,74,0.7)" : "rgba(106,209,255,0.7)"; }
      if (o.type === "rtb") { const f = G.nearestFarp(u); if (!f) continue; tx = f.x; ty = f.y; col = "rgba(106,209,255,0.6)"; }
      if (o.type === "unload" || o.type === "land") col = "rgba(106,209,255,0.7)";
      if (tx == null) continue;
      c.strokeStyle = col; c.lineWidth = 1.4 / z; c.setLineDash([5 / z, 5 / z]);
      c.beginPath(); c.moveTo(u.x, u.y);
      if (u.path && !u.t.air) for (let i = u.pi; i < u.path.length; i++) c.lineTo(u.path[i][0], u.path[i][1]); else c.lineTo(tx, ty);
      c.stroke(); c.setLineDash([]);
    }
    // order markers
    for (const mk of P.marks) {
      mk.t += 1 / 60;
      const k = mk.t / 0.7;
      c.strokeStyle = mk.col; c.globalAlpha = 1 - k; c.lineWidth = 2 / z;
      c.beginPath(); c.arc(mk.x, mk.y, (6 + k * 10) / Math.sqrt(z) * 2, 0, U.TAU); c.stroke(); c.globalAlpha = 1;
    }
    P.marks = P.marks.filter((mk) => mk.t < 0.7);
    // objective names
    for (const o of S.objectives) {
      const col = o.side === S.player ? "#9cc6ff" : "#ffb0a6";
      c.save(); c.translate(o.x, o.y - o.r - 8 / z); c.scale(1 / z, 1 / z);
      D.text(c, o.name + (o.contested ? " ⚔" : ""), 0, 0, 15, col, "center", 700); c.restore();
    }
    // units located by counter-battery radar
    for (const u of S.units) {
      if (!u.alive || !(u.cb > S.time) || !vis(u.x, u.y)) continue;
      const k = (S.time * 1.5) % 1;
      c.strokeStyle = u.side === S.player ? `rgba(255,211,106,${1 - k})` : `rgba(255,90,74,${1 - k})`; c.lineWidth = 2 / z;
      c.beginPath(); c.arc(u.x, u.y, 12 + k * 30, 0, U.TAU); c.stroke();
    }
    // health bars and markers
    for (const u of shown) bars(c, u, z);
    c.restore();
    // the selection box
    if (P.box && I.m.ldown && !(I.touch && !I.boxMode)) {
      const bx = Math.min(P.box.x0, I.m.x), by = Math.min(P.box.y0, I.m.y), bw = Math.abs(I.m.x - P.box.x0), bh = Math.abs(I.m.y - P.box.y0);
      if (bw + bh > 8) { c.strokeStyle = "#7dff8a"; c.lineWidth = 1; c.strokeRect(bx + 0.5, by + 0.5, bw, bh); c.fillStyle = "rgba(125,255,138,0.08)"; c.fillRect(bx, by, bw, bh); }
    }
  }
  function plate(c, u, z) {
    const S = G.S, col = D.SIDE[u.side], sel = P.sel.has(u.id);
    const r = u.t.men ? 11 : u.t.farp && u.farpState === "deployed" ? 18 : Math.max(5, u.rad * 0.85);
    const x = u.x + (u.t.air ? 0 : 0), y = u.y;
    c.globalAlpha = u.side === S.player ? 0.28 : 0.32;
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0, 0, U.TAU); c.fill();
    c.globalAlpha = 1;
    if (sel) { c.strokeStyle = "#7dff8a"; c.lineWidth = 2 / z; c.beginPath(); c.ellipse(x, y, r + 2, (r + 2) * 0.8, 0, 0, U.TAU); c.stroke(); }
    else if (P.info === u.id) { c.strokeStyle = "#ff8a7a"; c.lineWidth = 2 / z; c.beginPath(); c.ellipse(x, y, r + 2, (r + 2) * 0.8, 0, 0, U.TAU); c.stroke(); }
  }
  function bars(c, u, z) {
    const sel = P.sel.has(u.id);
    if (u.t.plane || u.t.drone) return;
    const show = sel || z > 1.7 || u.hp < u.t.hp;
    if (!show) return;
    const r = u.t.men ? 12 : Math.max(6, u.rad);
    c.save(); c.translate(u.x, u.y - r - (u.t.air ? u.alt * 0.3 : 0) - 4 / z); c.scale(1 / z, 1 / z);
    barsBody(c, u);
    c.restore();
  }
  function barsBody(c, u) {
    const S = G.S;
    const w = 26, f = u.hp / u.t.hp;
    c.fillStyle = "rgba(0,0,0,0.65)"; c.fillRect(-w / 2 - 1, -4, w + 2, 5);
    c.fillStyle = u.side === S.player ? (f > 0.5 ? "#7dff8a" : f > 0.25 ? "#ffd36a" : "#ff5a4a") : "#ff6a5a"; c.fillRect(-w / 2, -3, w * f, 3);
    if (u.t.heli && u.side === S.player) { c.fillStyle = "#6ad1ff"; c.fillRect(-w / 2, 1, w * (u.fuel / u.t.fuel), 2); }
    const lvl = G.level(u);
    if (lvl) D.text(c, "★".repeat(lvl), w / 2 + 3, -2, 10, "#ffd36a", "left", 700);
    if (u.t.heli && u.side === S.player && u.lastFire > S.time - 3 && u.t.weapons.some((w2, i) => w2.popup && u.rl[i] > 0)) {
      // fired this pass: crosshair struck through (as in Aviation General)
      c.strokeStyle = "#ff5a4a"; c.lineWidth = 1.4; c.beginPath(); c.arc(-w / 2 - 8, -1, 4, 0, U.TAU); c.moveTo(-w / 2 - 12, 3); c.lineTo(-w / 2 - 4, -5); c.stroke();
    }
    if (u.cargo && u.cargo.length) D.text(c, "▣", -w / 2 - 8, -1, 11, "#6ad1ff", "center", 700);
    if (u.downed) D.text(c, "NO FUEL", 0, -12, 11, "#ff5a4a", "center", 700);
    if (u.dig) D.text(c, "⛉".repeat(Math.min(2, Math.ceil(u.dig / 2))), -w / 2 - 6, -1, 10, "#c9d2da", "center", 700);
  }
  function updateFogCv() {
    const S = G.S, fc = P.fogCv.getContext("2d"), img = fc.createImageData(S.fogW, S.fogH);
    for (let i = 0; i < S.fog.length; i++) { img.data[i * 4 + 3] = S.fog[i] ? 0 : 105; }
    fc.putImageData(img, 0, 0);
  }

  /* ---------- the 3D view: the scene is drawn by render3d.js, the 2D canvas adds names, bars and the box ---------- */
  P.setView = function (mode, announce) {
    const R3 = AS.R3, S = G.S;
    if (mode === "3d") {
      AS.Store.set("view", "3d");
      if (!R3 || !R3.supported()) { if (announce) G.msg("3D needs WebGL 2 – the browser does not offer it.", S.player); P.is3d = false; return; }
      if (!R3.ready) { R3.load((ok) => { if (ok && G.S === S) P.setView("3d", announce); else if (!ok) G.msg("three.js could not be loaded (lib/three.min.js).", S.player); }); return; }
      const keep = { x: P.cam.x, y: P.cam.y };
      if (!R3.on || !R3.scene3For || R3.scene3For !== S) { P.is3d = R3.enter(S, P); R3.scene3For = S; } else P.is3d = true;
      if (P.is3d) {
        P.cam.x = keep.x; P.cam.y = keep.y; clampCam();
        if (R3.tainted && announce !== false) G.msg("3D: the photo map from the disk cannot be used – start the game from a web server (see README).", S.player);
      }
    } else {
      if (announce) AS.Store.set("view", "2d");
      if (P.is3d) { P.cam.z = U.clamp(P.cam.z, 0.45, 4); }
      P.is3d = false;
    }
  };
  function drawWorld3D(c) {
    const S = G.S, W = U.W, H = U.H;
    updateFogCv();
    AS.R3.render(P, P.frameDt);
    // objective names above their rings
    for (const o of S.objectives) {
      const p = AS.R3.project(o.x, o.y, AS.R3.ground(o.x, o.y) + 28);
      if (!p.front || p.y < TOP || p.y > H - BOT) continue;
      c.shadowColor = "rgba(0,0,0,0.8)"; c.shadowBlur = 4;
      D.text(c, o.name + (o.contested ? " ⚔" : ""), p.x, p.y, 15, o.side === S.player ? "#9cc6ff" : "#ffb0a6", "center", 700);
      c.shadowBlur = 0;
    }
    // labels of the range rings (V)
    for (const l of AS.R3.labels || []) {
      const p = AS.R3.project(l.x, l.y, AS.R3.ground(l.x, l.y) + 3);
      if (p.front) D.text(c, l.text, p.x, p.y - 8, 12, l.col, "center", 700);
    }
    // health bars, stars, markers
    for (const u of S.units) {
      if (!u.alive || u.inside || u.gone) continue;
      if (u.side !== S.player && !G.spotted(S.player, u)) continue;
      if (u.t.plane || u.t.drone) continue;
      if (!(P.sel.has(u.id) || P.cam.z > 2.4 || u.hp < u.t.hp)) continue;
      const p = AS.R3.unitScreen(u);
      if (!p.front || p.x < -20 || p.x > W + 20 || p.topY < TOP - 10 || p.topY > H - BOT + 10) continue;
      c.save(); c.translate(p.x, Math.min(p.topY, p.y - 10) - 5); barsBody(c, u); c.restore();
    }
    for (const mk of P.marks) mk.t += 1 / 60;
    P.marks = P.marks.filter((mk) => mk.t < 0.7);
    // the selection box
    if (P.box && I.m.ldown && !(I.touch && !I.boxMode)) {
      const bx = Math.min(P.box.x0, I.m.x), by = Math.min(P.box.y0, I.m.y), bw = Math.abs(I.m.x - P.box.x0), bh = Math.abs(I.m.y - P.box.y0);
      if (bw + bh > 8) { c.strokeStyle = "#7dff8a"; c.lineWidth = 1; c.strokeRect(bx + 0.5, by + 0.5, bw, bh); c.fillStyle = "rgba(125,255,138,0.08)"; c.fillRect(bx, by, bw, bh); }
    }
  }

  /* ---------- the HUD ---------- */
  function drawHud(c) {
    const S = G.S, W = U.W, H = U.H, sel = P.selected();
    // top bar
    c.fillStyle = "rgba(12,15,18,0.82)"; c.fillRect(0, 0, W, TOP);
    D.text(c, "AVIATION STRIKE", 12, TOP / 2 + 1, 15, "#ffd36a", "left", 900, D.LOGO);
    D.text(c, P.scen.title.length > 22 ? P.scen.title.slice(0, 21) + "…" : P.scen.title, 200, TOP / 2 + 1, 16, "#e8edf2", "left", 700);
    const left = S.scen.timeLimit - S.time;
    D.text(c, "Time " + U.fmtTime(left), 420, TOP / 2 + 1, 16, left < 300 ? "#ff6a5a" : "#e8edf2", "left", 700);
    const held = S.objectives.filter((o) => o.side === S.player).length;
    if (S.scen.mode === "defend") D.text(c, "Hold " + held + " (need " + S.scen.hold + ")", 540, TOP / 2 + 1, 16, held >= S.scen.hold ? "#9cc6ff" : "#ff6a5a", "left", 700);
    else D.text(c, "Objectives " + held + "/" + S.objectives.length, 540, TOP / 2 + 1, 16, "#9cc6ff", "left", 700);
    if (P.speed === 0) D.text(c, "PAUSED", W / 2 + 120, TOP / 2 + 1, 16, "#ffd36a", "center", 900);
    // bottom panel
    c.fillStyle = "rgba(12,15,18,0.86)"; c.fillRect(0, H - BOT, W, BOT);
    c.strokeStyle = "rgba(255,255,255,0.12)"; c.beginPath(); c.moveTo(0, H - BOT + 0.5); c.lineTo(W, H - BOT + 0.5); c.stroke();
    drawSelection(c, sel);
    if (P.coach) AS.Coach.draw(c, P);
    D.text(c, "SPECIALS", W - 218 - 176, H - BOT + 16, 13, "#ffd36a", "left", 900);
    for (const b of P.btns || []) D.button(c, b, inRect(I.m.x, I.m.y, b) && !b.disabled);
    drawMini(c);
    // messages
    const S2 = S.log.filter((l) => S.time - l.time < 14);
    S2.forEach((l, i) => { const a = U.clamp(1 - (S.time - l.time - 10) / 4, 0, 1); c.globalAlpha = a; D.text(c, l.text, 12, H - BOT - 14 - (S2.length - 1 - i) * 20, 15, "#e8edf2", "left", 700); c.globalAlpha = 1; });
    // the mode hint at the cursor
    const hints = { amove: "Attack-move: click the destination", unload: "Unload: click a landing zone", land: "Land: click a place", para: "Paratroopers: click the drop zone", uav: "Attack UAV: click a spotted enemy", recon: "Recon UAV: click the area to watch" };
    if (P.mode) { D.text(c, hints[P.mode] + " · right-click cancels", I.m.x + 16, I.m.y + 18, 14, "#ffd36a", "left", 700); }
    // tooltip for the unit under the cursor
    if (I.m.y > TOP && I.m.y < H - BOT && !P.box) {
      const u = pickUnit(I.m.x, I.m.y);
      if (u) {
        const T = u.t, s = T.name + (u.side === S.player ? "" : " (enemy)") + (u.t.men ? " · " + G.men(u) + " men" : "");
        c.font = `700 14px ${D.FONT}`; const tw = c.measureText(s).width;
        c.fillStyle = "rgba(10,12,14,0.85)"; c.fillRect(I.m.x + 14, I.m.y - 26, tw + 12, 20);
        D.text(c, s, I.m.x + 20, I.m.y - 16, 14, u.side === S.player ? "#fff" : "#ffb0a6", "left", 700);
      }
    }
  }
  function drawSelection(c, sel) {
    const S = G.S, H = U.H, x = 10, y = H - BOT + 10;
    if (!sel.length) {
      const e = P.info && G.byId(P.info);
      if (e && e.alive && G.spotted(S.player, e)) return unitInfo(c, e, x, y);
      D.text(c, "Click a unit or drag a box to select.", x, y + 14, 15, "#9aa6b0", "left", 600);
      D.text(c, "Right-click: move or attack · Space: pause · F1: tips", x, y + 36, 14, "#7f8a94", "left", 600);
      return;
    }
    if (sel.length === 1) return unitInfo(c, sel[0], x, y);
    const counts = new Map();
    for (const u of sel) counts.set(u.t.name, (counts.get(u.t.name) || 0) + 1);
    D.text(c, sel.length + " units selected", x, y + 10, 16, "#fff", "left", 700);
    let i = 0;
    for (const [n, k] of counts) { if (i >= 8) break; D.text(c, k + " × " + n, x + (i % 2) * 175, y + 36 + Math.floor(i / 2) * 22, 14, "#c9d2da", "left", 600); i++; }
  }
  function unitInfo(c, u, x, y) {
    const S = G.S, T = u.t;
    D.text(c, T.name, x, y + 8, 18, u.side === S.player ? "#fff" : "#ffb0a6", "left", 700);
    D.text(c, T.cls, x, y + 28, 13, "#9aa6b0", "left", 600);
    const lvl = G.level(u);
    D.text(c, "★".repeat(lvl) + "☆".repeat(3 - lvl), x + 350, y + 8, 15, "#ffd36a", "right", 700);
    D.text(c, T.men ? "Men" : "Condition", x, y + 50, 13, "#c9d2da", "left", 600);
    D.bar(c, x + 76, y + 46, 150, 8, u.hp / T.hp, u.hp > T.hp * 0.5 ? "#7dff8a" : u.hp > T.hp * 0.25 ? "#ffd36a" : "#ff5a4a");
    if (T.men) D.text(c, G.men(u) + " / " + T.men, x + 234, y + 50, 13, "#fff", "left", 700);
    let yy = y + 68;
    if (T.heli || T.uav) { D.text(c, "Fuel", x, yy, 13, "#c9d2da", "left", 600); D.bar(c, x + 76, yy - 4, 150, 8, u.fuel / T.fuel, "#6ad1ff"); D.text(c, U.fmtTime(u.fuel), x + 234, yy, 13, "#fff", "left", 700); yy += 18; }
    if (u.side === S.player) {
      T.weapons.forEach((w, i) => {
        if (yy > U.H - 14) return;
        const am = u.ammo[i] === Infinity ? "∞" : Math.floor(u.ammo[i]) + "/" + w.am;
        D.text(c, w.name, x, yy, 13, "#c9d2da", "left", 600); D.text(c, am, x + 230, yy, 13, "#fff", "left", 700); yy += 17;
      });
    }
    // state line
    let st = "";
    if (T.farp) st = { deployed: "Set up – helicopters land on the pads to refuel and rearm", mobile: "Packed up – press P to set up (45 s)", packing: "Packing up… " + Math.ceil(u.farpT) + " s", deploying: "Setting up… " + Math.ceil(u.farpT) + " s" }[u.farpState];
    else if (T.heli) st = u.downed ? "Out of fuel – needs a FARP" : u.servicing ? "At the FARP: refuelling and rearming" : u.alt < 0.5 ? "Landed" : u.alt > 30 ? "Pop-up" : "Low level (hidden behind trees and ridges)";
    else if (T.men) st = u.digT > 0 ? "Digging in…" : u.dig ? "Dug in (" + u.dig + ")" : u.speedNow > 0.3 ? "Moving" : "";
    if (u.cargo && u.cargo.length) st += (st ? " · " : "") + "Troops on board";
    if (!u.fireAtWill) st += (st ? " · " : "") + "Holding fire";
    if (st) D.text(c, st, x, U.H - 12, 13, "#ffd36a", "left", 600);
  }
  function drawMini(c) {
    const S = G.S, r = miniRect();
    c.drawImage(P.mini, r.x, r.y, r.w, r.h);
    // fog
    c.globalAlpha = 0.45; c.imageSmoothingEnabled = true; c.drawImage(P.fogCv, r.x, r.y, r.w, r.h); c.globalAlpha = 1;
    const sx = r.w / S.map.w, sy = r.h / S.map.h;
    for (const o of S.objectives) { c.strokeStyle = D.SIDE[o.side]; c.lineWidth = 1.5; c.beginPath(); c.arc(r.x + o.x * sx, r.y + o.y * sy, Math.max(3, o.r * sx), 0, U.TAU); c.stroke(); }
    for (const u of S.units) {
      if (!u.alive || u.inside || u.gone) continue;
      if (u.side !== S.player && !G.spotted(S.player, u)) continue;
      c.fillStyle = u.side === S.player ? (P.sel.has(u.id) ? "#7dff8a" : "#6aa8ff") : "#ff5a4a";
      const s = u.t.air ? 3 : 2.5;
      c.fillRect(r.x + u.x * sx - s / 2, r.y + u.y * sy - s / 2, s, s);
    }
    if (P.is3d) {
      const fp = AS.R3.footprint();
      c.strokeStyle = "#fff"; c.lineWidth = 1; c.beginPath();
      fp.forEach((p, i) => (i ? c.lineTo(r.x + p.x * sx, r.y + p.y * sy) : c.moveTo(r.x + p.x * sx, r.y + p.y * sy)));
      c.closePath(); c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); c.beginPath();
      fp.forEach((p, i) => (i ? c.lineTo(r.x + p.x * sx, r.y + p.y * sy) : c.moveTo(r.x + p.x * sx, r.y + p.y * sy)));
      c.closePath(); c.stroke(); c.restore();
    } else {
      const a = P.toWorld(0, TOP), b = P.toWorld(U.W, U.H - BOT);
      c.strokeStyle = "#fff"; c.lineWidth = 1; c.strokeRect(r.x + a.x * sx, r.y + a.y * sy, (b.x - a.x) * sx, (b.y - a.y) * sy);
    }
    c.strokeStyle = "rgba(255,255,255,0.3)"; c.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  }
})(window.AS);
