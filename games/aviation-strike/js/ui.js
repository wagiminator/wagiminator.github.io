/* Aviation Strike: start screen, army choice (campaigns), briefing and help */
"use strict";

(function (AS) {
  const { U, D, G, Input: I } = AS;
  const A = AS.Audio, M = AS.Map;
  const States = (AS.States = AS.States || {});
  const inRect = (x, y, b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

  // a menu: buttons, keyboard/gamepad focus, click handling
  function menu(st, items) {
    st.items = items;
    if (st.focus == null || st.focus >= items.length) st.focus = 0;
    if (I.key("ArrowDown") || I.padHit(13)) st.focus = (st.focus + 1) % items.length;
    if (I.key("ArrowUp") || I.padHit(12)) st.focus = (st.focus + items.length - 1) % items.length;
    if (I.m.moved) items.forEach((b, k) => { if (inRect(I.m.x, I.m.y, b)) st.focus = k; });
    if (I.m.lrelease) { for (const b of items) if (inRect(I.m.x, I.m.y, b) && !b.disabled) { A.sfx("click"); b.on(); return; } }
    else if ((I.key("Enter") || I.key("Space")) && items[st.focus] && !items[st.focus].disabled) { A.sfx("click"); items[st.focus].on(); }
  }

  /* the background of the menus: the tutorial battlefield, slowly panning, with helicopters flying over it */
  let bgT = 0;
  const flyers = [];
  function background(c, dt, dim = 0.35) {
    const W = U.W, H = U.H, tr = AS.baseTerrain;
    bgT += dt || 0;
    c.fillStyle = "#11161a"; c.fillRect(0, 0, W, H);
    if (!tr) return;
    const z = 1.25, m = AS.baseMap;
    const vw = W / z, vh = H / z;
    const cx = U.clamp(1100 + Math.sin(bgT * 0.03) * 500, vw / 2, m.w - vw / 2), cy = U.clamp(800 + Math.cos(bgT * 0.025) * 280, vh / 2, m.h - vh / 2);
    c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-cx, -cy);
    c.drawImage(tr, (cx - vw / 2) * D.RES, (cy - vh / 2) * D.RES, vw * D.RES, vh * D.RES, cx - vw / 2, cy - vh / 2, vw, vh);
    for (const h of m.houses) D.drawHouse(c, h);
    for (const b of m.bridges) D.drawBridge(c, b);
    // helicopters crossing the screen
    if (!flyers.length) {
      const mk = (type, side, dx, dy) => ({ id: flyers.length + 1, type, t: AS.TYPES[type], side, x: 0, y: 0, ang: 0, tAng: 0, alt: 30, rad: 6, dx, dy, cargo: [] });
      flyers.push(mk("tiger", "DE", 0, 0), mk("lkh", "DE", -70, 50), mk("nh90", "DE", -150, -40), mk("nh90", "DE", -210, 30));
    }
    const fx = cx - vw / 2 - 300 + ((bgT * 55 + 600) % (vw + 700)), fy = cy - 40;
    for (const f of flyers) {
      f.x = fx + f.dx; f.y = fy + f.dy + Math.sin(bgT * 0.7 + f.dx) * 6; f.ang = 0.06; f.alt = 34;
      D.drawUnit(c, f, { time: bgT, sel: false });
    }
    c.restore();
    c.fillStyle = `rgba(10,13,16,${dim})`; c.fillRect(0, 0, W, H);
  }
  AS.background = background;

  // the tutorial map and its picture (Higgsfield photo map or painted by code) for the menus and the battle
  function buildBase() {
    if (!AS.baseMap) AS.baseMap = M.build(AS.TUTORIAL.map);
    const photo = AS.Assets && AS.Assets.mapPhoto("tutorial");
    AS.baseTerrain = photo ? D.photoTerrain(AS.baseMap, photo) : D.renderTerrain(AS.baseMap);
    D.photoMap = !!photo;
  }
  AS.buildBase = buildBase;

  States.boot = {
    enter() {
      this.n = 2; this.loaded = false;
      if (typeof location !== "undefined" && /[?&]unlock\b/.test(location.search)) AS.Store.set("progress", { tut: true });
      if (typeof location !== "undefined" && /[?&]3d\b/.test(location.search)) AS.Store.set("view", "3d");
      if (typeof location !== "undefined" && /[?&]2d\b/.test(location.search)) AS.Store.set("view", "2d");
      if (AS.Assets) AS.Assets.load(() => { this.loaded = true; });
      else this.loaded = true;
    },
    update() {
      if (!this.loaded) return;
      if (--this.n > 0) return;
      buildBase();
      AS.Main.setState("title");
    },
    draw(c) {
      c.fillStyle = "#0e1216"; c.fillRect(0, 0, U.W, U.H);
      D.text(c, "AVIATION STRIKE", U.W / 2, U.H / 2 - 20, 48, "#ffd36a", "center", 900, D.LOGO);
      const As = AS.Assets;
      D.text(c, this.loaded ? "Preparing the map…" : "Loading graphics… " + (As ? As.done + "/" + As.total : ""), U.W / 2, U.H / 2 + 34, 20, "#c9d2da", "center", 700);
    },
  };

  States.title = {
    enter() { this.focus = 0; },
    input() {
      const prog = AS.Store.get("progress", { tut: false });
      const W = U.W, bx = W - 400, items = [];
      items.push({ label: "Tutorial: Operation Brückenkopf", on: () => AS.Main.setState("briefing", { scen: AS.TUTORIAL }) });
      items.push({ label: prog.tut ? "Campaigns" : "Campaigns (win the tutorial)", disabled: !prog.tut, on: () => AS.Main.setState("armies") });
      items.push({ label: "How to play", on: () => AS.Main.setState("help", { back: "title" }) });
      items.push({ label: "Database", on: () => AS.Main.setState("database", { back: "title" }) });
      items.push({ label: "Sound: " + (A.muted ? "off" : "on") + " (M)", on: () => A.toggleMute() });
      items.push({ label: "Voices: " + (A.voices ? "on" : "off"), on: () => A.toggleVoices() });
      const v3 = AS.Store.get("view", "3d") === "3d", ok3 = AS.R3 && AS.R3.supported();
      items.push({ label: "View: " + (v3 ? (ok3 ? "3D" : "3D (no WebGL 2 – 2D is used)") : "2D (top-down)"), on: () => AS.Store.set("view", v3 ? "2d" : "3d") });
      if (v3 && ok3) items.push({ label: AS.R3.gfxLabel(), on: () => AS.R3.cycleGfx() });
      items.push({ label: "Fullscreen (F)", on: () => AS.Main.toggleFullscreen() });
      items.forEach((b, k) => Object.assign(b, { x: bx, y: 222 + k * 42, w: 350, h: 35, size: 17 }));
      menu(this, items);
    },
    update(dt) { this.dt = dt; },
    draw(c) {
      const W = U.W, H = U.H;
      background(c, this.dt, 0.3);
      const g = c.createLinearGradient(0, 0, 0, 220); g.addColorStop(0, "rgba(10,12,16,0.75)"); g.addColorStop(1, "rgba(10,12,16,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, 220);
      c.fillStyle = "rgba(10,12,16,0.5)"; c.fillRect(W - 420, 206, 390, (this.items || []).length * 42 + 22);
      c.shadowColor = "rgba(0,0,0,0.75)"; c.shadowBlur = 16;
      D.text(c, "AVIATION STRIKE", W / 2, 84, 66, "#ffd36a", "center", 900, D.LOGO);
      D.text(c, "Real-time Strategy · Combined Arms Warfare · 2031", W / 2, 142, 24, "#ffffff", "center", 700);
      D.text(c, "Attack helicopters, transport helicopters, FARPs, paratroopers and air defence", W / 2, 172, 18, "#e8edf2", "center", 600);
      c.shadowBlur = 0;
      (this.items || []).forEach((b, k) => D.button(c, b, k === this.focus));
      c.fillStyle = "rgba(10,12,16,0.6)"; c.fillRect(0, H - 50, W, 50);
      D.text(c, "Version 1.0 · Graphics made with Higgsfield · Mouse, touch, keyboard or gamepad · F fullscreen · M sound", W / 2, H - 32, 15, "#c9d2da", "center", 600);
      D.text(c, "CC-BY-SA 3.0 wagiminator.github.io", W / 2, H - 12, 12, "#9aa6b1", "center", 600);
    },
  };

  /* the four armies and their campaigns (unlocked by winning the tutorial) */
  function flag(c, nat, x, y, w, h) {
    if (nat === "DE") { ["#111", "#d0021b", "#ffce00"].forEach((col, i) => { c.fillStyle = col; c.fillRect(x, y + (i * h) / 3, w, h / 3 + 0.5); }); }
    else if (nat === "RU") { ["#fff", "#0039a6", "#d52b1e"].forEach((col, i) => { c.fillStyle = col; c.fillRect(x, y + (i * h) / 3, w, h / 3 + 0.5); }); }
    else if (nat === "US") {
      for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? "#fff" : "#b22234"; c.fillRect(x, y + (i * h) / 7, w, h / 7 + 0.5); }
      c.fillStyle = "#3c3b6e"; c.fillRect(x, y, w * 0.42, h * 4 / 7);
      c.fillStyle = "#fff"; for (let i = 0; i < 12; i++) c.fillRect(x + 4 + (i % 4) * (w * 0.1), y + 4 + Math.floor(i / 4) * (h * 0.16), 2, 2);
    } else {
      c.fillStyle = "#de2910"; c.fillRect(x, y, w, h);
      c.fillStyle = "#ffde00"; star(c, x + w * 0.17, y + h * 0.27, h * 0.17);
      for (const [a, b] of [[0.33, 0.1], [0.4, 0.2], [0.4, 0.35], [0.33, 0.45]]) star(c, x + w * a, y + h * b, h * 0.06);
    }
    c.strokeStyle = "rgba(255,255,255,0.3)"; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.4 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }

  States.armies = {
    enter() { this.focus = 0; this.pick = null; },
    input() {
      const W = U.W, H = U.H, cw = Math.min(290, (W - 80) / 4 - 12), x0 = W / 2 - (cw * 4 + 36) / 2;
      const items = ["DE", "RU", "US", "CN"].map((n, i) => ({ label: "", nat: n, x: x0 + i * (cw + 12), y: 130, w: cw, h: 430, on: () => { if (AS.Campaign.BATTLES[n]) AS.Main.setState("campaign", { army: n }); else this.pick = n; } }));
      items.push({ label: "Back", x: W / 2 - 100, y: H - 80, w: 200, h: 38, on: () => AS.Main.setState("title") });
      menu(this, items);
      if (I.key("Escape")) AS.Main.setState("title");
    },
    update(dt) { this.dt = dt; },
    draw(c) {
      const W = U.W, H = U.H;
      background(c, this.dt, 0.7);
      D.text(c, "CAMPAIGNS", W / 2, 60, 40, "#ffd36a", "center", 900, D.LOGO);
      D.text(c, "Choose an army – eight battles each, survivors keep their experience from battle to battle", W / 2, 100, 18, "#e8edf2", "center", 600);
      for (const [k, b] of (this.items || []).entries()) {
        if (!b.nat) { D.button(c, b, k === this.focus); continue; }
        const arm = AS.ARMIES[b.nat], sel = k === this.focus;
        D.panel(c, b.x, b.y, b.w, b.h, 0.85);
        if (sel) { c.strokeStyle = "#ffd36a"; c.lineWidth = 2; c.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); }
        flag(c, b.nat, b.x + 14, b.y + 14, 60, 38);
        D.text(c, arm.name, b.x + 84, b.y + 26, 16, "#fff", "left", 700);
        D.text(c, "vs " + AS.ARMIES[arm.enemy].name, b.x + 84, b.y + 44, 13, "#9aa6b0", "left", 600);
        const ready = !!AS.Campaign.BATTLES[b.nat], st = ready ? AS.Campaign.state(b.nat) : null;
        AS.CAMPAIGNS[b.nat].forEach((bt, i) => {
          const won = st && st.won[i];
          D.text(c, (won ? "✓ " : "") + (i + 1) + ". " + bt[0], b.x + 16, b.y + 84 + i * 30, 15, won ? "#7dff8a" : st && st.battle === i ? "#fff" : "#c9d2da", "left", 600);
          D.text(c, bt[1] === "defend" ? "Defence" : "Attack", b.x + b.w - 14, b.y + 84 + i * 30, 13, bt[1] === "defend" ? "#9cc6ff" : "#ffb0a6", "right", 700);
        });
        if (ready) {
          D.text(c, st.battle >= 8 ? "Campaign won" : st.battle ? "Continue: battle " + (st.battle + 1) + " of 8" : "Start the campaign", b.x + b.w / 2, b.y + b.h - 40, 16, "#ffd36a", "center", 700);
        } else {
          D.text(c, this.pick === b.nat ? "In preparation" : "", b.x + b.w / 2, b.y + b.h - 50, 16, "#ffd36a", "center", 700);
          D.text(c, "Battles follow in a later version", b.x + b.w / 2, b.y + b.h - 24, 13, "#7f8a94", "center", 600);
        }
      }
    },
  };

  /* the campaign of one army: battles, the core force and what comes next */
  States.campaign = {
    enter(arg) { this.army = arg.army; this.focus = 0; this.confirm = false; },
    input() {
      const W = U.W, H = U.H, army = this.army, st = AS.Campaign.state(army), n = AS.Campaign.BATTLES[army].length;
      const items = [];
      if (st.battle < n) items.push({ label: "Briefing: " + AS.Campaign.BATTLES[army][st.battle].title, x: W - 380, y: H - 84, w: 330, h: 42, size: 17, on: () => AS.Main.setState("briefing", { scen: AS.Campaign.scenario(army, st.battle) }) });
      items.push({ label: this.confirm ? "Click again to restart" : "Restart campaign", x: W - 640, y: H - 84, w: 240, h: 42, on: () => { if (this.confirm) { AS.Campaign.reset(army); this.confirm = false; } else this.confirm = true; } });
      items.push({ label: "Back", x: 50, y: H - 84, w: 160, h: 42, on: () => AS.Main.setState("armies") });
      menu(this, items);
      if (I.key("Escape")) AS.Main.setState("armies");
    },
    update(dt) { this.dt = dt; },
    draw(c) {
      const W = U.W, H = U.H, army = this.army, st = AS.Campaign.state(army), B = AS.Campaign.BATTLES[army];
      background(c, this.dt, 0.75);
      flag(c, army, 50, 32, 54, 34);
      D.text(c, AS.ARMIES[army].name.toUpperCase() + " – CAMPAIGN", 120, 50, 32, "#ffd36a", "left", 900, D.LOGO);
      D.panel(c, 50, 100, 470, 470, 0.85);
      B.forEach((b, i) => {
        const y = 128 + i * 54, won = st.won[i], cur = st.battle === i;
        if (cur) { c.fillStyle = "rgba(255,211,106,0.14)"; c.fillRect(56, y - 20, 458, 48); }
        D.text(c, (won ? "✓ " : cur ? "► " : "") + (i + 1) + ". " + b.title, 70, y, 18, won ? "#7dff8a" : cur ? "#fff" : "#9aa6b0", "left", 700);
        D.text(c, (b.mode === "defend" ? "Defence, hold " + b.hold + " of " + b.objectives.length : "Attack, " + b.objectives.length + " objectives") + " · " + b.time + " min", 90, y + 20, 13, b.mode === "defend" ? "#9cc6ff" : "#ffb0a6", "left", 600);
      });
      // the core force
      const x = 550, w = W - x - 50;
      D.panel(c, x, 100, w, 470, 0.85);
      D.text(c, st.battle >= B.length ? "The campaign is won." : "Core force for battle " + (st.battle + 1), x + 16, 124, 18, "#ffd36a", "left", 700);
      const groups = new Map();
      for (const u of st.core) { const g = groups.get(u.type) || { n: 0, xp: 0, best: 0 }; g.n++; g.xp += u.xp; g.best = Math.max(g.best, AS.xpLevel(u.xp)); groups.set(u.type, g); }
      let i = 0;
      for (const [type, g] of groups) {
        const yy = 156 + Math.floor(i / 2) * 26, xx = x + 16 + (i % 2) * (w / 2);
        D.text(c, g.n + " × " + AS.TYPES[type].name, xx, yy, 15, "#fff", "left", 600);
        const avg = AS.xpLevel(g.xp / g.n);
        D.text(c, "★".repeat(avg) + "☆".repeat(3 - avg), xx + w / 2 - 40, yy, 14, "#ffd36a", "right", 700);
        i++;
      }
      const yy = 156 + Math.ceil(i / 2) * 26 + 12;
      if (st.battle < B.length) {
        const add = B[st.battle].own.add;
        D.text(c, add.length ? "Reinforcements: " + add.map((t) => AS.TYPES[t].name).join(", ") : "No reinforcements in this battle.", x + 16, yy, 14, "#9cc6ff", "left", 600);
        D.wrap(c, "Plus the FARP, paratroopers and attack UAVs in every battle. Survivors keep their experience (+" + AS.Campaign.SURVIVE_XP + " for each battle survived).", x + 16, yy + 24, w - 32, 13, "#9aa6b0", 1.3, 600);
      }
      (this.items || []).forEach((b, k) => D.button(c, b, k === this.focus));
    },
  };

  States.briefing = {
    enter(arg) { this.scen = arg.scen; this.focus = 0; this.thumb = null; },
    input() {
      const W = U.W, H = U.H, back = this.scen.campaign ? () => AS.Main.setState("campaign", { army: this.scen.campaign }) : () => AS.Main.setState("title");
      const items = [
        { label: "Start the battle", x: W - 300, y: H - 84, w: 250, h: 42, size: 18, on: () => AS.Main.setState("play", { scen: this.scen }) },
        { label: "Back", x: W - 560, y: H - 84, w: 230, h: 42, on: back },
      ];
      menu(this, items);
      if (I.key("Escape")) AS.Main.setState("title");
    },
    update(dt) { this.dt = dt; },
    draw(c) {
      const W = U.W, H = U.H, sc = this.scen;
      background(c, this.dt, 0.72);
      D.text(c, sc.title.toUpperCase(), 50, 64, 38, "#ffd36a", "left", 900, D.LOGO);
      let y = 120;
      for (const p of sc.briefing) y = D.wrap(c, p, 50, y, Math.min(560, W - 640), 17, "#e8edf2", 1.35) + 12;
      // the map with the objectives
      const mw = Math.min(520, W - 680), mh = mw * (sc.map.h / sc.map.w), mx = W - mw - 50, my = 110;
      if (!this.thumb) {
        const ph = AS.Assets && AS.Assets.mapPhoto(sc.mapId);
        if (sc.prebuilt) this.thumb = ph ? D.thumb(ph, Math.round(mw), Math.round(mh)) : D.planThumb(sc.prebuilt);
        else if (AS.baseTerrain) this.thumb = D.thumb(AS.baseTerrain, Math.round(mw), Math.round(mh));
        if (sc.mapId && sc.mapId !== "tutorial" && AS.Assets && !ph) { AS.Assets.loadOne("map_" + sc.mapId); this.waitPhoto = true; }
      } else if (this.waitPhoto && AS.Assets.mapPhoto(sc.mapId)) { this.waitPhoto = false; this.thumb = D.thumb(AS.Assets.mapPhoto(sc.mapId), Math.round(mw), Math.round(mh)); }
      if (this.thumb) c.drawImage(this.thumb, mx, my, mw, mh);
      c.strokeStyle = "rgba(255,255,255,0.4)"; c.strokeRect(mx + 0.5, my + 0.5, mw, mh);
      const sx = mw / sc.map.w, sy = mh / sc.map.h;
      if (sc.mode !== "defend") { c.fillStyle = "rgba(61,139,255,0.25)"; c.fillRect(mx, my, 320 * sx, mh); D.text(c, "Your forces", mx + 6, my + mh - 12, 13, "#9cc6ff", "left", 700); }
      else { c.fillStyle = "rgba(229,72,58,0.22)"; c.fillRect(mx + mw - 300 * sx, my, 300 * sx, mh); D.text(c, "Enemy attack", mx + mw - 6, my + mh - 12, 13, "#ffb0a6", "right", 700); }
      for (const o of sc.objectives) {
        c.strokeStyle = sc.mode === "defend" ? "#6aa8ff" : "#ff6a5a"; c.lineWidth = 2; c.beginPath(); c.arc(mx + o.x * sx, my + o.y * sy, o.r * sx, 0, U.TAU); c.stroke();
        c.shadowColor = "#000"; c.shadowBlur = 4; D.text(c, o.name, mx + o.x * sx, my + (o.y - o.r) * sy - 9, 14, "#fff", "center", 700); c.shadowBlur = 0;
      }
      D.text(c, "Objectives: " + sc.objectives.map((o) => o.name).join(", "), mx, my + mh + 22, 15, "#c9d2da", "left", 600);
      D.text(c, (sc.mode === "defend" ? "Hold " + sc.hold + " of them for " : "Time limit: ") + sc.timeLimit / 60 + " minutes", mx, my + mh + 44, 15, "#c9d2da", "left", 600);
      (this.items || []).forEach((b, k) => D.button(c, b, k === this.focus));
    },
  };

  const HELP = [
    ["Controls", [
      ["Select", "Left click, drag a box, double-click = all of that type on screen, Shift adds"],
      ["Move / attack", "Right-click the ground / an enemy (touch: tap)"],
      ["Attack-move", "A, then click: units stop and fight what they meet"],
      ["Board a helicopter", "Select infantry, right-click an NH90"],
      ["Unload / land", "U / L, then click a landing zone"],
      ["Back to the FARP", "R (helicopters also go back by themselves)"],
      ["FARP pack up / set up", "P (30 s / 45 s)"],
      ["Stop · Hold · Fire at will", "S · H · X"],
      ["Dig in (infantry)", "D"],
      ["Groups", "Ctrl+1…9 store, 1…9 select, twice = jump there"],
      ["Camera", "Arrow keys, screen edge, right/middle drag, wheel, minimap"],
      ["3D view", "Title or pause menu: View 2D / 3D. Q / E or middle drag turn, PageUp / PageDown or middle drag tilt, Home: north up"],
      ["Overlays", "G Go/No Go · V sight and weapon ranges (labelled with the real ranges) · T known air defence"],
      ["Pause · speed", "Space · buttons at the top right"],
      ["Tips · menu", "F1 · Esc"],
      ["Sound · fullscreen", "M · F"],
    ]],
    ["Rules", [
      ["Go / No Go", "Tracked vehicles cannot enter forests (except on roads), wheeled ones stay out of the marsh; the river is crossed at bridges, the ford, by swimming infantry or by the amphibious BMP-3."],
      ["Sight", "Forests, villages and ridges block the view. Units in forests and villages are seen only from close by or when they fire."],
      ["Helicopters", "They fly low behind cover and pop up to fire. Fuel runs out; on the four pads of the FARP they refuel, rearm and are repaired. On the ground they are easy targets."],
      ["Air defence", "Pantsir, Tor-M2 and Verba fire at every aircraft and drone they can see in reach – at helicopters in low-level flight only at about two thirds of it."],
      ["Counter-battery", "Every gun or rocket launcher that fires is located by radar and visible to the other side for 15 seconds."],
      ["Objectives", "Taken when your ground troops stand in the circle and no enemy is left in it."],
      ["Experience", "Hits and kills earn stars (★): better aim, faster reloading, keeps into the next battle."],
      ["Database", "In the title and pause menus: every system of the four armies with its picture, its values and how to play it."],
    ]],
  ];
  States.help = {
    enter(arg) { this.back = arg && arg.back; },
    input() {
      const items = [{ label: "Back", x: U.W / 2 - 100, y: U.H - 60, w: 200, h: 38, on: () => this.leave() }];
      menu(this, items);
      if (I.key("Escape")) this.leave();
    },
    leave() { if (this.back === "play") { AS.P.menu = true; AS.Main.setState("play", { resume: true }); } else AS.Main.setState("title"); },
    update(dt) { this.dt = dt; },
    draw(c) {
      const W = U.W;
      background(c, this.dt, 0.82);
      D.text(c, "HOW TO PLAY", W / 2, 46, 34, "#ffd36a", "center", 900, D.LOGO);
      const colW = (W - 120) / 2;
      HELP.forEach(([title, rows], ci) => {
        const x = 50 + ci * (colW + 20);
        D.text(c, title, x, 92, 20, "#ffd36a", "left", 700);
        let y = 120;
        for (const [k, v] of rows) {
          D.text(c, k, x, y, 15, "#fff", "left", 700);
          y = D.wrap(c, v, x + (ci ? 175 : 240), y, colW - (ci ? 185 : 250), 14, "#c9d2da", 1.25) + 6;
        }
      });
      (this.items || []).forEach((b) => D.button(c, b, true));
    },
  };
})(window.AS);
