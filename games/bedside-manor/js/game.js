/* BEDSIDE MANOR: interface, building tools, panels, theme, saving and the play state */
"use strict";

(function (XA) {
  const { U, States } = XA;
  const A = XA.Audio, I = XA.Input, G = XA.G, UI = XA.UI, Sim = XA.Sim, R = XA.R, D = XA.D;
  const { txt, panel, inRect, wrap } = UI;
  // text that must stay inside its box: a little smaller first, then shortened with an ellipsis
  function bodyText(c, s, x, y, size, color, align = "center", maxW = 0) {
    s = String(s);
    if (maxW > 0) {
      const font = (sz) => `700 ${sz}px ${XA.Theme.body}`;
      let sz = size; c.font = font(sz);
      while (c.measureText(s).width > maxW && sz > size * 0.78) { sz -= 0.5; c.font = font(sz); }
      if (c.measureText(s).width > maxW) { while (s.length > 2 && c.measureText(s + "…").width > maxW) s = s.slice(0, -1); s = s.trimEnd() + "…"; }
      return UI.bodyText(c, s, x, y, sz, color, align);
    }
    return UI.bodyText(c, s, x, y, size, color, align);
  }
  const { OBJ, ROOMS, DISEASES: DIS, STAFF } = D;
  const W = U.W, H = U.H;
  const FONT = "'Fredoka', 'Arial Rounded MT Bold', sans-serif", BODY = "Nunito, 'Segoe UI', Arial, sans-serif", OUT = "#1c2233";
  const TEAL = "#3bb3a8", GOLD = "#ffd36b", SOFT = "#e6eef4", PINK = "#ff8fb1";

  /* ---------- theme for the shared screens ---------- */
  XA.Theme = {
    font: FONT, body: BODY, outline: OUT, round: 14,
    fonts: ["600 30px Fredoka", "700 20px Nunito"],
    accent: GOLD, soft: SOFT, menuText: "#f4f8fb", menuSel: "#ffffff", menuSize: 30, keyCol: GOLD,
    panel: "rgba(24,40,58,0.88)", panelStroke: "rgba(160,220,215,0.75)",
    sel: (t) => `rgba(59,179,168,${0.85 + 0.08 * Math.sin(t * 5)})`,
    songs: { title: "title" }, stageWord: "LEVEL", hsTitle: "FINEST HOSPITALS",
    voiceTest: "Welcome to Bedside Manor.", sayHighscore: "A new record! The patients will talk about this for years.",
    hsDefault: [["DR QUACK", 300000, "1"], ["MATRON", 240000, "1"], ["NURSE PRIM", 190000, "1"], ["DR PILLS", 150000, "1"], ["DR SNIFF", 120000, "1"], ["PORTER", 90000, "1"], ["DR PLASTER", 70000, "1"], ["DR SPLINT", 50000, "1"], ["INTERN", 30000, "1"], ["PATIENT", 10000, "1"]],
    stageLabel: () => "1",
    controls: [
      ["MOUSE", [["left click", "build · select"], ["left drag", "draw a room"], ["right drag", "move the view"], ["right click", "cancel"], ["wheel", "zoom"]]],
      ["KEYBOARD", [["W A S D / arrows", "move the view"], ["Q / E", "zoom"], ["Space · 1 2 3", "pause · speed"], ["R", "turn an object"], ["Esc", "cancel · menu"], ["F5", "save"]]],
      ["HOSPITAL", [["reception", "+ receptionist"], ["GP's office", "+ doctor"], ["diagnosis", "exam · scope"], ["cures", "pharmacy & co."], ["operations", "ward + theatre"], ["HOSPITAL window", "bank · prices"]]],
    ],
    howto: "Patients register at the reception, see the GP, go on to a diagnosis room if the doctor is not sure, then need the right treatment room. Drag a rectangle for a room, click a wall for the door and place its equipment. Faxes bring emergencies, visitors, epidemics and pay demands; the HOSPITAL window holds the bank, the prices, the policy and the research. Hungry people need a cafeteria and a cook, operations need a ward and two surgeons, and a consultant teaches in the training room. Seven hospitals, each bigger and harder than the last – or a sandbox with your own settings.",
    start() { UI.go("intro"); },
    back(ctx, t, kind) { backdrop(ctx, t, kind); },
    logo(ctx, t, y) { logo(ctx, t, y); },
    onCheat(on) { if (on && Sim.S) Sim.S.money += 100000; },
  };
  XA.SECRET = [83, 67, 65, 76, 80, 69, 76];   // SCALPEL

  function backdrop(ctx, t, kind) {
    if (R.title) {
      const z = 1.03 + Math.sin(t * 0.2) * 0.015;
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.drawImage(R.title, -W / 2, -H / 2, W, H); ctx.restore();
    } else { ctx.fillStyle = "#7cc6e8"; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = kind === "menu" ? "rgba(14,26,40,0.66)" : "rgba(14,26,40,0.18)"; ctx.fillRect(0, 0, W, H);
  }
  function logo(ctx, t, y) {
    ctx.save(); ctx.translate(W / 2, y); ctx.rotate(Math.sin(t * 0.8) * 0.01);
    const g = ctx.createLinearGradient(0, -50, 0, 40); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#bff2ea");
    txt(ctx, "BEDSIDE MANOR", 0, 0, 92, g);
    ctx.restore();
    bodyText(ctx, "A HOSPITAL FOR THE STRANGELY AILING", W / 2, y + 64, 22, "#fff7e0");
  }

  /* ---------- saving ---------- */
  const SAVE = XA.PREFIX + ".save";
  function hasSave() { try { return !!localStorage.getItem(SAVE); } catch (e) { return false; } }
  function saveGame(quiet) {
    try { localStorage.setItem(SAVE, Sim.serialize()); if (!quiet) toast("Game saved"); } catch (e) { toast("Could not save"); }
  }
  function loadGame() {
    try { const s = localStorage.getItem(SAVE); if (!s) return false; Sim.load(s); R.invalidate(); return true; } catch (e) { return false; }
  }

  /* ---------- state of the interface ---------- */
  let tool = null, cat = null, sel = null, speed = 1, paused = false, modal = null, toastMsg = null, hoverTile = null, quakeT = 0;
  let drag = null, pan = null, lastMsg = null, hireRole = "doctor";
  const SPEEDS = [0, 1, 2, 3];
  function toast(s) { toastMsg = { s, t: 0 }; }
  function say(key) { const s = D.PA[key]; if (!s) return; A.sfx("chime"); setTimeout(() => { if (!A.paClip(key)) A.say(s, { rate: 0.98, pitch: 1.05 }); }, 900); ticker("📢 " + s); }
  let tick = [];
  function ticker(s) { tick.push({ s, t: 0 }); if (tick.length > 4) tick.shift(); }

  Sim.onPA = (k) => say(k);
  Sim.onNews = (s, kind) => { ticker(s); A.sfx(kind === "bad" ? "bad" : "news"); };
  Sim.onText = (i, j, s, col) => R.text(i, j, s, col);
  Sim.onCure = (p, r) => { A.sfx("cure"); if (r.type === "sunlamp" || r.type === "scope") A.sfx("zap"); if (r.type === "shrinker" || r.type === "toaster" || r.type === "magnet") A.sfx("boing"); };
  Sim.onDrink = () => A.sfx("can");
  Sim.onMonth = (h) => { A.sfx("month"); const net = sum(h.in) - sum(h.out); ticker(`Month report: ${h.cured} cured, ${net >= 0 ? "+" : "-"}$${U.fmt(Math.abs(net))}`); saveGame(true); };
  Sim.onEnd = (won) => { modal = { kind: won ? "won" : "lost", t: 0 }; A.jingle(won ? "clear" : "gameover"); if (won) { G.run = { score: score(), cheated: G.cheat }; unlock(Sim.S.level + 1); } };
  Sim.onFax = () => A.sfx("news");
  Sim.onQuake = () => { quakeT = 2.2; A.sfx("bad"); };
  Sim.onBoom = () => A.sfx("bad");
  Sim.onResearch = () => A.sfx("cure");
  Sim.onCollapse = () => A.sfx("bad");
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  function score() { const S = Sim.S; return Math.max(0, Math.round(S.money + S.rep * 60 + S.stats.cured * 800 - Sim.date().m * 2000)); }

  /* ---------- layout ---------- */
  const TOP = 44, BAR = 86;
  const CATS = [
    { k: "rooms", label: "ROOMS" }, { k: "corridor", label: "FURNISH" }, { k: "equip", label: "EQUIP ROOMS" }, { k: "hire", label: "HIRE STAFF" },
    { k: "sell", label: "SELL" },
  ];
  const CATW = 128;
  function catRect(n) { return { x: 10 + n * (CATW + 6), y: H - BAR + 8, w: CATW, h: 30 }; }
  // the room the player is furnishing right now (only one at a time)
  const building = () => Sim.S.rooms.find((r) => r.building);
  const DECOR = ["plant", "radiator", "bin", "magazines", "extinguisher", "cooler", "bench"];
  const PER = 11;
  let page = 0;
  const pages = () => Math.max(1, Math.ceil(allItems().length / PER));
  function items() { const a = allItems(); page = Math.min(page, Math.max(0, Math.ceil(a.length / PER) - 1)); return a.slice(page * PER, page * PER + PER); }
  function turnPage(d) { const n = pages(); if (n > 1) { page = (page + d + n) % n; A.sfx("tool"); } }
  function allItems() {
    const br = building();
    if (br) {
      const need = Sim.needs(br), out = need.map((n) => ({ k: n.type, kind: "obj", need: true, left: n.want - n.have, label: OBJ[n.type].name, cost: 0, icon: OBJ[n.type].spr }));
      const extra = D.EQUIP.filter((k) => OBJ[k].rooms && OBJ[k].rooms.includes(br.type) && !need.some((n) => n.type === k)).concat(DECOR);
      for (const k of extra) out.push({ k, kind: "obj", label: OBJ[k].name, cost: OBJ[k].cost, icon: OBJ[k].spr });
      return out;
    }
    if (cat === "rooms") return D.ROOM_ORDER.filter((k) => Sim.roomOffered(k)).map((k) => ({ k, kind: "room", label: ROOMS[k].short, cost: ROOMS[k].cost, icon: OBJ[ROOMS[k].main].spr, locked: Sim.roomLocked(k) }));
    if (cat === "corridor") return D.CORRIDOR.map((k) => ({ k, kind: "obj", label: OBJ[k].name, cost: OBJ[k].cost, icon: OBJ[k].spr }));
    if (cat === "equip") return D.EQUIP.map((k) => ({ k, kind: "obj", label: OBJ[k].name, cost: OBJ[k].cost, icon: OBJ[k].spr }));
    return [];
  }
  function itemRect(n) { return { x: 10 + n * 112, y: H - BAR - 96, w: 106, h: 92 }; }

  /* ---------- drawing the interface ---------- */
  function drawTop(c, t) {
    const S = Sim.S, d = Sim.date();
    const g = c.createLinearGradient(0, 0, 0, TOP); g.addColorStop(0, "rgba(22,38,56,0.95)"); g.addColorStop(1, "rgba(30,52,72,0.92)");
    c.fillStyle = g; c.fillRect(0, 0, W, TOP);
    c.fillStyle = "rgba(160,220,215,0.5)"; c.fillRect(0, TOP - 2, W, 2);
    bodyText(c, `$${U.fmt(S.money)}`, 16, 22, 24, S.money < 0 ? "#ff8a80" : GOLD, "left");
    bodyText(c, `${d.day} ${Sim.MONTHS[d.month]} · Year ${d.year}`, 190, 22, 19, SOFT, "left");
    // reputation bar
    bodyText(c, "Reputation", 390, 22, 17, SOFT, "left");
    c.fillStyle = "rgba(0,0,0,0.4)"; c.beginPath(); c.roundRect(488, 13, 150, 18, 9); c.fill();
    const rp = S.rep / 1000; c.fillStyle = rp > 0.4 ? TEAL : rp > 0.2 ? "#f2b84b" : "#e85d5d"; c.beginPath(); c.roundRect(488, 13, 150 * rp, 18, 9); c.fill();
    bodyText(c, String(Math.round(S.rep)), 563, 22, 15, "#ffffff");
    bodyText(c, `Cured ${S.stats.cured}`, 660, 22, 18, SOFT, "left");
    const pats = S.people.filter((p) => p.kind === "patient" && p.state !== "home").length;
    bodyText(c, `In: ${pats}`, 770, 22, 18, SOFT, "left");
    for (const b of TOPBTN) topButton(c, b, (b.k === "hospital" && modal && modal.kind === "hospital") || (b.k === "staff" && modal && modal.kind === "staff"));
    SPEEDBTN.forEach((b) => {
      const on = (speed === b.s && !paused) || (b.s === 0 && paused);
      c.fillStyle = on ? TEAL : "rgba(255,255,255,0.14)"; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 6); c.fill();
      c.fillStyle = "#fff";
      if (b.s === 0) { c.fillRect(b.x + 12, b.y + 8, 4, 14); c.fillRect(b.x + 20, b.y + 8, 4, 14); }
      else for (let n = 0; n < b.s; n++) { const x0 = b.x + 18 - b.s * 4 + n * 8; c.beginPath(); c.moveTo(x0, b.y + 8); c.lineTo(x0 + 8, b.y + 15); c.lineTo(x0, b.y + 22); c.fill(); }
    });
  }
  const SPEEDBTN = SPEEDS.map((s, i) => ({ s, x: W - 168 + i * 40, y: 7, w: 36, h: 30 }));
  const TOPBTN = [{ k: "hospital", label: "HOSPITAL", x: 850, w: 96 }, { k: "staff", label: "STAFF", x: 952, w: 70 }, { k: "menu", label: "MENU", x: 1028, w: 70 }].map((b) => Object.assign(b, { y: 7, h: 30 }));
  function topButton(c, b, on) {
    const hov = inRect(I.mouse, b.x, b.y, b.w, b.h);
    c.fillStyle = on ? TEAL : hov ? "rgba(255,255,255,0.26)" : "rgba(255,255,255,0.14)"; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 6); c.fill();
    bodyText(c, b.label, b.x + b.w / 2, b.y + 16, 15, "#ffffff");
  }

  function drawBar(c, t) {
    const g = c.createLinearGradient(0, H - BAR, 0, H); g.addColorStop(0, "rgba(30,52,72,0.93)"); g.addColorStop(1, "rgba(18,30,46,0.97)");
    c.fillStyle = g; c.fillRect(0, H - BAR, W, BAR);
    c.fillStyle = "rgba(160,220,215,0.5)"; c.fillRect(0, H - BAR, W, 2);
    CATS.forEach((ct, n) => {
      const r = catRect(n), on = cat === ct.k || (ct.k === "sell" && tool && tool.kind === "sell") || (ct.k === "hire" && modal && modal.kind === "hire");
      const hov = inRect(I.mouse, r.x, r.y, r.w, r.h);
      c.fillStyle = on ? TEAL : hov ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.12)"; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 8); c.fill();
      bodyText(c, ct.label, r.x + r.w / 2, r.y + 16, 16, "#fff");
    });
    // what the tool does / hints
    let hint = "Click people, rooms and things to look at them · right drag moves the view · wheel zooms";
    if (tool && tool.kind === "room") hint = tool.phase === "door" ? "Click a wall of the new room for its door · right click goes back" : `Drag a rectangle for the ${ROOMS[tool.type].name} (at least ${ROOMS[tool.type].w} x ${ROOMS[tool.type].h}) · right click cancels`;
    if (tool && tool.kind === "obj") hint = `Click to place the ${OBJ[tool.type].name} (${tool.room && Sim.needLeft(Sim.roomById(tool.room), tool.type) ? "included" : "$" + OBJ[tool.type].cost}) · R turns it · right click stops`;
    else if (building()) hint = "Pick a piece below and put it into the new room · click a placed piece to move it · Done opens the room";
    if (tool && tool.kind === "sell") hint = "Click furniture you bought to sell it for half its price · rooms are sold in their window";
    bodyText(c, hint, 10, H - 24, 16, SOFT, "left", 680);
    // the latest messages
    tick.forEach((m, n) => { m.t += 1 / 60; });
    tick = tick.filter((m) => m.t < 14);
    const ms = tick.slice(-2);
    ms.forEach((m, n) => { const a = Math.min(1, (14 - m.t) / 2); c.globalAlpha = a; bodyText(c, m.s, W - 12, H - BAR + 22 + n * 24, 16, n === ms.length - 1 ? "#ffffff" : "#b9c8d4", "right", W - 712); c.globalAlpha = 1; });
    // furnishing a new room: what is missing, and the buttons to finish
    const br = building();
    if (br) {
      const bx = 10, by = H - BAR - 96 - 70, bw = 620;
      panel(c, bx - 4, by - 4, bw, 60);
      const miss = Sim.needs(br).filter((n) => n.have < n.want);
      bodyText(c, `FURNISHING THE ${ROOMS[br.type].name.toUpperCase()}`, bx + 10, by + 14, 16, GOLD, "left", 330);
      bodyText(c, miss.length ? "Place: " + miss.map((n) => `${n.want - n.have} × ${OBJ[n.type].name}`).join(", ") : "All set – open the room!", bx + 10, by + 38, 14, miss.length ? "#ffffff" : "#8fd8a8", "left", 330);
      btn(c, bx + 344, by + 8, 84, "Auto", () => { const res = Sim.autoFurnish(br); if (res.ok) { A.sfx("build"); setTool(null); } else { A.sfx("deny"); toast(res.why); } }, "rgba(255,255,255,0.16)", 36);
      btn(c, bx + 434, by + 8, 84, "Done", () => { const res = Sim.finishRoom(br); if (res.ok) { A.sfx("room"); setTool(null); sel = { r: br }; } else { A.sfx("deny"); toast(res.why); } }, miss.length ? "rgba(255,255,255,0.16)" : "rgba(59,179,168,0.95)", 36);
      btn(c, bx + 524, by + 8, 84, "Cancel", () => { Sim.cancelRoom(br); R.invalidate(); setTool(null); A.sfx("demolish"); toast("Room given up – money back"); }, "rgba(200,80,80,0.85)", 36);
    }
    // item row of the open category
    const its = items();
    if (its.length) {
      const r0 = itemRect(0), r1 = itemRect(its.length - 1);
      c.fillStyle = "rgba(18,30,46,0.88)"; c.beginPath(); c.roundRect(r0.x - 6, r0.y - 6, r1.x + r1.w - r0.x + 12, r0.h + 12, 12); c.fill();
      if (pages() > 1) {
        const px = itemRect(PER - 1).x + 110;
        btn(c, px, r0.y, 30, "›", () => turnPage(1), "rgba(59,179,168,0.9)", 44); btn(c, px, r0.y + 48, 30, "‹", () => turnPage(-1), "rgba(255,255,255,0.18)", 44);
        bodyText(c, `Page ${page + 1} of ${pages()}`, px + 26, r0.y - 14, 13, "#ffffff", "right");
      }
      its.forEach((it, n) => {
        const r = itemRect(n), on = tool && tool.type === it.k, hov = inRect(I.mouse, r.x, r.y, r.w, r.h);
        const afford = !it.locked && (it.need || Sim.S.money >= it.cost || G.cheat);
        c.fillStyle = on ? "rgba(59,179,168,0.9)" : hov ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)"; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 10); c.fill();
        R.icon(c, it.icon, r.x + r.w / 2, r.y + 36, 58);
        c.globalAlpha = afford ? 1 : 0.5;
        bodyText(c, it.label.length > 14 ? it.label.slice(0, 13) + "…" : it.label, r.x + r.w / 2, r.y + 70, 13, "#ffffff");
        if (it.need) bodyText(c, it.left ? `${it.left} to place` : "✔ placed", r.x + r.w / 2, r.y + 84, 13, it.left ? "#ffd27a" : "#8fd8a8");
        else if (it.locked) bodyText(c, "Research first", r.x + r.w / 2, r.y + 84, 13, "#ff9a8a");
        else bodyText(c, `$${U.fmt(it.cost)}`, r.x + r.w / 2, r.y + 84, 13, GOLD);
        c.globalAlpha = 1;
        if (it.need && it.left) { c.strokeStyle = "#ffd27a"; c.lineWidth = 2; c.beginPath(); c.roundRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 10); c.stroke(); }
      });
      // tooltip
      its.forEach((it, n) => {
        const r = itemRect(n);
        if (!inRect(I.mouse, r.x, r.y, r.w, r.h)) return;
        const od = OBJ[it.k];
        const info = it.kind === "room" ? (it.locked ? "Not invented yet – build a Research Lab and let a doctor work on it. " : "") + ROOMS[it.k].info + (ROOMS[it.k].staff && !ROOMS[it.k].surgeon && !ROOMS[it.k].teacher && it.k !== "canteen" ? ` Needs a ${STAFF[ROOMS[it.k].staff].name.toLowerCase()}${ROOMS[it.k].psych ? " with psychiatry training" : ""}.` : "")
          : it.need ? `Needed in the ${ROOMS[building().type].name} – included in its price.` + (od.info ? " " + od.info : "")
          : od.info + (od.rooms ? ` For: ${od.rooms.map((k) => ROOMS[k].short).join(", ")}.` : od.inRooms ? " Fits in the hall and in rooms." : "");
        const tw = 380, tx = Math.min(W - tw - 10, r.x), ty = r.y - 122;
        panel(c, tx, ty, tw, 114);
        bodyText(c, it.kind === "room" ? ROOMS[it.k].name : OBJ[it.k].name, tx + 12, ty + 18, 17, GOLD, "left");
        wrap(c, info, tx + 12, ty + 40, tw - 24, 18, 14, "#ffffff");
      });
    }
  }

  // the advisor: first steps on the way to a working hospital
  const STEPS = [
    ["Put a Reception Desk in the hall", (S) => S.objs.some((o) => o.type === "reception")],
    ["Hire a receptionist", (S) => S.people.some((p) => p.role === "receptionist")],
    ["Build a GP's Office", (S) => S.rooms.some((r) => r.type === "gp" && !r.building)],
    ["Hire a doctor", (S) => S.people.some((p) => p.role === "doctor")],
    ["Benches for the waiting patients", (S) => S.objs.filter((o) => o.type === "bench").length >= 2],
    ["Build a Pharmacy and hire a nurse", (S) => S.rooms.some((r) => r.type === "pharmacy") && S.people.some((p) => p.role === "nurse")],
    ["An Examination Room helps diagnosis", (S) => S.rooms.some((r) => r.type === "exam" || r.type === "scope")],
    ["Toilets, drinks and a handyman", (S) => S.rooms.some((r) => r.type === "toilets") && S.objs.some((o) => o.type === "drinks" || o.type === "cooler") && S.people.some((p) => p.role === "handyman")],
  ];
  function drawSteps(c) {
    const S = Sim.S;
    if (S.stepsDone) return;
    const done = STEPS.map(([, f]) => f(S));
    if (done.every(Boolean)) { S.stepsDone = true; ticker("Well done – the hospital is up and running!"); return; }
    const x = 10, y = TOP + 10, w = 290;
    c.fillStyle = "rgba(20,34,50,0.82)"; c.beginPath(); c.roundRect(x, y, w, 30 + STEPS.length * 21, 10); c.fill();
    bodyText(c, "FIRST STEPS", x + 12, y + 16, 15, GOLD, "left");
    STEPS.forEach(([s], n) => { bodyText(c, (done[n] ? "✔ " : "• ") + s, x + 12, y + 38 + n * 21, 13, done[n] ? "#8fd8a8" : "#ffffff", "left"); });
  }
  function drawGoals(c) {
    const x = W - 280, y = TOP + 10, S = Sim.S;
    c.fillStyle = "rgba(20,34,50,0.82)"; c.beginPath(); c.roundRect(x, y, 270, 98, 10); c.fill();
    // what is going on right now: emergency, epidemic, visitor
    const ev = [];
    if (S.emerg) ev.push([`EMERGENCY ${S.emerg.cured}/${S.emerg.n} ${DIS[S.emerg.dis].name}`, `${Math.max(0, Math.ceil(S.emerg.until - S.day))} days left`, "#ff8a80"]);
    if (S.epi) ev.push([`EPIDEMIC: ${Sim.infected().length} infected`, S.epi.declared ? "declared" : `inspector in ${Math.max(0, Math.ceil(S.epi.until - S.day))} days`, "#9fe08a"]);
    if (S.vip) ev.push([`VISITOR: ${S.vip.name}`, "is looking round", GOLD]);
    if (Sim.winter()) ev.push(["Winter", "radiators keep people happy", "#a9d4ff"]);
    // shown side by side at the top of the view
    ev.forEach(([a, b, col], n) => {
      const xx = Math.max(S.stepsDone ? 10 : 310, W / 2 - (ev.length * 236) / 2) + n * 236, yy = TOP + 8;
      c.fillStyle = "rgba(20,34,50,0.82)"; c.beginPath(); c.roundRect(xx, yy, 228, 40, 10); c.fill();
      bodyText(c, a, xx + 10, yy + 13, 13, col, "left", 210); bodyText(c, b, xx + 10, yy + 29, 12, SOFT, "left", 210);
    });
    const d = Sim.date(), L = Sim.level();
    if (L.sandbox) {
      bodyText(c, `SANDBOX · month ${d.m + 1}`, x + 12, y + 16, 14, GOLD, "left");
      [["Patients cured", U.fmt(S.stats.cured)], ["Reputation", U.fmt(S.rep)], ["Patients in", U.fmt(S.people.filter((p) => p.kind === "patient" && p.state !== "home").length)]].forEach(([l, v], n) => {
        bodyText(c, l, x + 12, y + 38 + n * 21, 13, "#ffffff", "left", 140); bodyText(c, v, x + 258, y + 38 + n * 21, 13, SOFT, "right", 100);
      });
      return;
    }
    bodyText(c, `GOALS · month ${d.m + 1} of ${L.months}`, x + 12, y + 16, 14, GOLD, "left");
    Sim.goals().forEach(([label, v, g], n) => {
      const ok = v >= g, yy = y + 38 + n * 21;
      bodyText(c, label, x + 12, yy, 13, ok ? "#8fd8a8" : "#ffffff", "left", 100);
      bodyText(c, `${label === "Bank balance" ? "$" + U.fmt(v) : U.fmt(v)} / ${label === "Bank balance" ? "$" + U.fmt(g) : U.fmt(g)}`, x + 258, yy, 13, ok ? "#8fd8a8" : SOFT, "right", 140);
    });
  }

  /* ---------- the info window of the selected thing ---------- */
  const PX = W - 316, PY = TOP + 118, PW = 306;
  let buttons = [];
  function btn(c, x, y, w, label, act, col = "rgba(59,179,168,0.9)", h = 28, size = 15) {
    const hov = inRect(I.mouse, x, y, w, h);
    c.fillStyle = hov ? "#5fd0c4" : col; c.beginPath(); c.roundRect(x, y, w, h, 7); c.fill();
    bodyText(c, label, x + w / 2, y + h / 2 + 1, size, "#ffffff", "center", w - 4);
    buttons.push({ x, y, w, h, act });
  }
  function bar(c, x, y, w, v, col, label) {
    bodyText(c, label, x, y + 7, 14, SOFT, "left");
    c.fillStyle = "rgba(0,0,0,0.4)"; c.beginPath(); c.roundRect(x + 96, y, w - 96, 14, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.roundRect(x + 96, y, Math.max(6, (w - 96) * U.clamp(v, 0, 1)), 14, 7); c.fill();
  }
  function stars(n) { return "★".repeat(n) + "☆".repeat(5 - n); }
  function patientStatus(p) {
    const S = Sim.S;
    switch (p.state) {
      case "toReception": case "regWait": return "Waiting to register";
      case "queue": { const r = Sim.roomById(p.queueRoom); if (!r) return "Waiting"; const k = r.queue.indexOf(p.id); return p.errand === "drink" ? "Getting a drink" : p.errand === "snack" ? "Getting a snack" : `Waiting for the ${ROOMS[r.type].name}${k >= 0 ? ` (${k + 1}. in line)` : ""}`; }
      case "eating": return p.sitting ? "Enjoying a meal" : "Carrying a tray";
      case "inRoom": { const r = Sim.roomById(p.room); return r ? r.type === "ward" ? `Resting on the Ward · ${Math.min(99, Math.round(p.t / ROOMS.ward.time * 100))} %` : `In the ${ROOMS[r.type].name}` : "In a room"; }
      case "leaving": { const r = Sim.roomById(p.room); return r ? `Leaving the ${ROOMS[r.type].name}` : "Leaving"; }
      case "needRoom": return `Needs a ${ROOMS[p.need].name}`;
      case "home": return p.cured ? "Cured – going home" : "Going home";
      default: return "…";
    }
    void S;
  }
  function drawPanel(c) {
    if (!sel) return;
    const S = Sim.S;
    let h = 200;
    if (sel.p) {
      const p = sel.p; if (!S.people.includes(p)) { sel = null; return; }
      h = p.kind === "patient" ? 276 : p.kind === "vip" ? 160 : p.role === "doctor" || p.role === "nurse" ? 330 : 268;
      panel(c, PX, PY, PW, h);
      R.icon(c, `${p.spr}_fi`, PX + 34, PY + 44, 64);
      bodyText(c, p.name, PX + 70, PY + 22, 19, "#ffffff", "left", PW - 114);
      if (p.kind === "vip") {
        bodyText(c, "Very important visitor", PX + 70, PY + 46, 15, GOLD, "left", PW - 84);
        wrap(c, "Looks round the hospital and gives it marks: clean floors, watered plants, working machines, short queues and happy patients count.", PX + 14, PY + 92, PW - 28, 18, 14, "#dfe8ee");
      } else if (p.kind === "patient") {
        const dd = DIS[p.disease];
        const tag = p.emergency || p.infected;
        bodyText(c, p.known || p.cured ? dd.name : `Not diagnosed yet · ${Math.round(p.cert * 100)}% sure`, PX + 70, PY + 46, 15, p.known ? PINK : SOFT, "left", PW - (tag ? 170 : 84));
        bodyText(c, patientStatus(p), PX + 70, PY + 68, 14, GOLD, "left", PW - 84);
        bar(c, PX + 14, PY + 92, PW - 28, p.health, p.health > 0.4 ? "#6ad08a" : "#e85d5d", "Health");
        bar(c, PX + 14, PY + 114, PW - 28, p.happy, p.happy > 0.4 ? "#ffd36b" : "#e85d5d", "Mood");
        bar(c, PX + 14, PY + 136, PW - 28, 1 - p.thirst, "#6ab8ff", "Thirst");
        bar(c, PX + 14, PY + 158, PW - 28, 1 - p.bladder, "#b48cff", "Toilet");
        bar(c, PX + 14, PY + 180, PW - 28, 1 - (p.hunger || 0), "#f0a45c", "Food");
        if (tag) bodyText(c, p.emergency ? "EMERGENCY" : "CONTAGIOUS", PX + PW - 14, PY + 46, 13, p.emergency ? "#ff8a80" : "#9fe08a", "right");
        if (p.known || p.cured) wrap(c, dd.text, PX + 14, PY + 206, PW - 28, 15, 12.5, "#dfe8ee");
        if (p.state === "queue" && !p.called) btn(c, PX + 14, PY + h - 38, 116, "Treat first", () => { if (Sim.treatFirst(p)) toast(`${p.name} goes to the front of the queue`); });
        if (p.state !== "home") btn(c, PX + PW - 130, PY + h - 38, 116, "Send home", () => { Sim.repAdd(-2); p.state = "home"; p.path = null; if (p.queueRoom) { const r = Sim.roomById(p.queueRoom); if (r) r.queue = r.queue.filter((x) => x !== p.id); } sel = null; });
      } else {
        bodyText(c, `${Sim.rank(p)}${p.psych ? " · Psychiatrist" : ""}${p.surgeon ? " · Surgeon" : ""}`, PX + 70, PY + 46, 15, PINK, "left", PW - 84);
        bodyText(c, p.role === "doctor" || p.role === "nurse" ? stars(p.skill) : `Skill ${stars(p.skill)}`, PX + 70, PY + 68, 15, GOLD, "left", PW - 84);
        const job = p.state === "class" ? `In class: ${({ skill: "medicine", psych: "psychiatry", surgeon: "surgery" })[p.course]} – ${Math.round((p.learn || 0) * 100)} %` : p.state === "course" ? `On a course – back in ${Math.max(1, Math.ceil(p.courseUntil - Sim.S.day))} days` : p.job ? (p.role === "receptionist" ? "At the reception" : Sim.roomById(p.job) ? `Works in the ${ROOMS[Sim.roomById(p.job).type].name}` : "") : p.state === "rest" ? "Having a break" : p.task ? ({ fix: "Repairing a machine", water: "Watering a plant", litter: "Cleaning up" })[p.task.kind] : "Looking for work";
        bodyText(c, job, PX + 14, PY + 96, 15, "#ffffff", "left", PW - 28);
        bar(c, PX + 14, PY + 118, PW - 28, 1 - p.fatigue, p.fatigue < 0.7 ? "#6ad08a" : "#e85d5d", "Energy");
        bar(c, PX + 14, PY + 140, PW - 28, p.morale === undefined ? 0.75 : p.morale, (p.morale || 0) > 0.4 ? "#ffd36b" : "#e85d5d", "Morale");
        bodyText(c, `Wage $${U.fmt(p.wage)} a month`, PX + 14, PY + 170, 15, SOFT, "left", PW - 28);
        if (p.role === "doctor" || p.role === "nurse") {
          // learning: away on a course for money, or in the hospital's own training room for free
          const KINDS = [["skill", "Skill"], ["psych", "Psychiatry"], ["surgeon", "Surgery"]].filter(([k]) => Sim.canCourse(p, k));
          if (p.state === "class") btn(c, PX + 14, PY + 192, 130, "Leave the class", () => Sim.leaveClass(p), "rgba(255,255,255,0.18)", 26);
          else if (KINDS.length) {
            bodyText(c, "Course (8 – 12 days away)", PX + 14, PY + 192, 13, SOFT, "left");
            KINDS.forEach(([k, l], n) => btn(c, PX + 14 + n * 94, PY + 202, 90, `${l === "Psychiatry" ? "Psych." : l} $${(Sim.courseCost(p, k) / 1000).toFixed(1)}k`, () => { if (Sim.S.money < Sim.courseCost(p, k) && !G.cheat) { A.sfx("deny"); toast("Not enough money"); return; } Sim.sendCourse(p, k); toast(`${p.name} is off on a course for ${k === "skill" ? 8 : 12} days`); }, "rgba(59,179,168,0.9)", 26, 12.5));
            if (Sim.roomOffered("training")) {
              const has = Sim.roomsOf("training").length, free = has && Sim.freeDesks();
              bodyText(c, has ? free ? "Class in the Training Room (free)" : "The Training Room is full" : "Class: build a Training Room", PX + 14, PY + 240, 13, SOFT, "left");
              if (free) KINDS.forEach(([k, l], n) => btn(c, PX + 14 + n * 94, PY + 250, 90, l, () => { if (Sim.sendClass(p, k)) { toast(`${p.name} goes to class`); if (!S.people.some((q) => q.role === "doctor" && q.skill >= 5 && q !== p && q.state !== "leave")) ticker("The class needs a consultant (five stars) as a teacher."); } else A.sfx("deny"); }, "rgba(120,110,200,0.9)", 26));
            }
          }
        }
        if (p.role === "handyman") {
          const F = ["all", "fix", "litter", "water"], L = { all: "Everything", fix: "Repairs first", litter: "Cleaning first", water: "Plants first" }, f = p.focus || "all";
          bodyText(c, "Priority", PX + 14, PY + 203, 14, SOFT, "left"); btn(c, PX + 100, PY + 190, PW - 114, L[f], () => { p.focus = F[(F.indexOf(f) + 1) % F.length]; }, "rgba(59,179,168,0.9)", 26);
        }
        if (p.job && p.role !== "handyman" && p.state !== "course" && p.state !== "class") btn(c, PX + 14, PY + h - 38, 130, "Free to move", () => { Sim.unassign(p); p.state = "idle"; p.noJobUntil = Sim.S.day + 0.3; });
        btn(c, PX + PW - 100, PY + h - 38, 86, "Fire", () => { Sim.fire(p); sel = null; A.sfx("demolish"); }, "rgba(200,80,80,0.9)");
      }
    } else if (sel.r) {
      const r = sel.r; if (!S.rooms.includes(r)) { sel = null; return; }
      const def = ROOMS[r.type], m = Sim.mainObj(r);
      h = def.machine ? 262 : 196;
      panel(c, PX, PY, PW, h);
      R.icon(c, OBJ[def.main].spr, PX + 40, PY + 44, 62);
      bodyText(c, def.name, PX + 80, PY + 24, 19, "#ffffff", "left", PW - 124);
      const st = r.staff && S.people.find((q) => q.id === r.staff), st2 = r.staff2 && S.people.find((q) => q.id === r.staff2);
      if (def.staffN === 2) { const n = (st ? 1 : 0) + (st2 ? 1 : 0); bodyText(c, n === 2 ? `${st.name.split(" ").pop()} & ${st2.name.split(" ").pop()}` : r.queue.length || r.patient ? `${n} of 2 surgeons!` : "Surgeons come when needed", PX + 80, PY + 48, 15, n === 2 || !(r.queue.length || r.patient) ? GOLD : "#ff9a8a", "left", PW - 94); }
      else if (def.teacher && !st) bodyText(c, S.people.some((q) => q.state === "class") ? "No consultant to teach!" : "No students at the moment", PX + 80, PY + 48, 15, S.people.some((q) => q.state === "class") ? "#ff9a8a" : GOLD, "left", PW - 94);
      else bodyText(c, def.staff ? (st ? `${st.name}${st.state === "duty" ? "" : " (on the way)"}` : `No ${STAFF[def.staff].name.toLowerCase()}${def.psych ? " (psychiatrist)" : ""}!`) : "No staff needed", PX + 80, PY + 48, 15, def.staff && !st ? "#ff9a8a" : GOLD, "left", PW - 94);
      const inBed = r.type === "ward" ? `${S.people.filter((q) => q.room === r.id && q.pose === "lie").length} of ${Sim.roomObjs(r).filter((o) => o.type === "bed").length} beds taken · ` : "";
      bodyText(c, `${inBed}${r.queue.length} waiting · ${r.w} x ${r.h}`, PX + 80, PY + 70, 15, SOFT, "left", PW - 94);
      wrap(c, def.info, PX + 14, PY + 100, PW - 28, 17, 13, "#dfe8ee");
      if (def.machine && m) bar(c, PX + 14, PY + 148, PW - 28, 1 - m.wear, m.wear < 0.6 ? "#6ad08a" : "#e85d5d", m.broken ? "BROKEN" : "Condition");
      if (def.machine && m && !r.building) {
        btn(c, PX + 14, PY + 174, 134, m.call ? "Handyman called" : "Call handyman", () => { if (Sim.callHandyman(r)) toast("The handyman is on the way"); else { A.sfx("deny"); toast("There is no handyman"); } }, m.call ? "rgba(255,255,255,0.18)" : "rgba(59,179,168,0.9)", 28);
        btn(c, PX + 158, PY + 174, 134, `Replace $${U.fmt(Sim.replaceCost(r))}`, () => { if (S.money < Sim.replaceCost(r) && !G.cheat) { A.sfx("deny"); toast("Not enough money"); return; } Sim.replaceMachine(r); A.sfx("build"); toast("A brand new machine"); }, "rgba(120,110,200,0.9)", 28);
      }
      if (r.building) {
        bodyText(c, "Under construction", PX + 14, PY + h - 24, 15, "#ffd27a", "left", 120);
        btn(c, PX + PW - 166, PY + h - 38, 152, "Furnish it", () => { const nx = Sim.needs(r).find((n) => n.have < n.want); sel = null; setTool(nx ? { kind: "obj", type: nx.type, turn: false, room: r.id } : null); });
      } else btn(c, PX + PW - 150, PY + h - 38, 136, `Sell ($${U.fmt(r.cost * 0.5)})`, () => { Sim.sellRoom(r); sel = null; A.sfx("demolish"); R.invalidate(); }, "rgba(200,80,80,0.9)");
    } else if (sel.o) {
      const o = sel.o; if (!S.objs.includes(o)) { sel = null; return; }
      const d = OBJ[o.type];
      h = 150;
      panel(c, PX, PY, PW, h);
      R.icon(c, d.spr, PX + 40, PY + 44, 62);
      bodyText(c, d.name, PX + 80, PY + 24, 19, "#ffffff", "left", PW - 124);
      wrap(c, d.info || "", PX + 80, PY + 50, PW - 94, 17, 13, "#dfe8ee");
      if (o.type === "plant") bar(c, PX + 14, PY + 92, PW - 28, o.water, "#6ab8ff", "Water");
      if (o.type === "reception") { const st = o.staff && S.people.find((q) => q.id === o.staff); bodyText(c, st ? st.name : "No receptionist!", PX + 14, PY + 98, 15, st ? GOLD : "#ff9a8a", "left", PW - 28); }
      if (Sim.canSell(o)) btn(c, PX + PW - 150, PY + h - 38, 136, `Sell ($${U.fmt(d.cost * 0.5)})`, () => { Sim.sellObj(o); sel = null; A.sfx("demolish"); }, "rgba(200,80,80,0.9)");
    }
    if (sel) btn(c, PX + PW - 34, PY + 8, 26, "✕", () => { sel = null; }, "rgba(255,255,255,0.15)", 24);
  }

  /* ---------- big windows: hire, staff list, hospital ---------- */
  function drawModal(c, t) {
    if (!modal) return;
    const S = Sim.S;
    modal.t += 1 / 60;
    c.fillStyle = "rgba(10,18,28,0.45)"; c.fillRect(0, 0, W, H);
    const close = (x, y) => btn(c, x, y, 30, "✕", () => { modal = null; }, "rgba(255,255,255,0.16)", 28);
    if (modal.kind === "hire") {
      const x = W / 2 - 430, y = 90, w = 860, h = 500;
      panel(c, x, y, w, h);
      txt(c, "HIRE STAFF", W / 2, y + 34, 34, GOLD);
      ["doctor", "nurse", "handyman", "cook", "receptionist"].forEach((role, n) => {
        const bx = x + 34 + n * 160;
        btn(c, bx, y + 64, 152, (role === "handyman" ? "HANDYMEN" : STAFF[role].name.toUpperCase() + "S"), () => { hireRole = role; }, hireRole === role ? "rgba(59,179,168,0.95)" : "rgba(255,255,255,0.14)", 32);
      });
      const list = S.cands[hireRole] || [];
      list.forEach((cd, n) => {
        const cx = x + 40 + n * 266, cy = y + 120;
        c.fillStyle = "rgba(255,255,255,0.08)"; c.beginPath(); c.roundRect(cx, cy, 250, 300, 12); c.fill();
        R.icon(c, `${cd.spr}_fi`, cx + 125, cy + 72, 120);
        bodyText(c, cd.name, cx + 125, cy + 150, 18, "#ffffff", "center", 230);
        if (cd.role === "doctor") bodyText(c, Sim.rank(cd), cx + 125, cy + 128, 14, PINK);
        bodyText(c, stars(cd.skill), cx + 125, cy + 176, 20, GOLD);
        if (cd.psych || cd.surgeon) bodyText(c, [cd.psych && "Psychiatrist", cd.surgeon && "Surgeon"].filter(Boolean).join(" · "), cx + 125, cy + 200, 15, PINK);
        bodyText(c, `$${U.fmt(cd.wage)} a month`, cx + 125, cy + 226, 16, SOFT);
        btn(c, cx + 45, cy + 252, 160, "Hire", () => { Sim.hire(cd); A.sfx("hire"); toast(`${cd.name} joins the team`); }, "rgba(59,179,168,0.95)", 34);
      });
      if (!list.length) bodyText(c, "No more applicants at the moment – new ones come every ten days.", W / 2, y + 260, 18, SOFT);
      bodyText(c, "New applicants arrive every ten days. Wages are paid daily.", W / 2, y + h - 26, 15, SOFT);
      close(x + w - 44, y + 12);
    } else if (modal.kind === "staff") {
      const x = W / 2 - 420, y = 80, w = 840, h = 540;
      panel(c, x, y, w, h);
      txt(c, "YOUR STAFF", W / 2, y + 32, 32, GOLD);
      const st = S.people.filter((p) => p.kind === "staff" && !p.fired);
      if (!st.length) bodyText(c, "Nobody works here yet. Hire staff with HIRE STAFF.", W / 2, y + 120, 18, SOFT);
      const sp = Math.max(1, Math.ceil(st.length / 14)), pg = Math.min(modal.page || 0, sp - 1);
      if (sp > 1) { btn(c, x + 30, y + 14, 34, "‹", () => { modal.page = (pg - 1 + sp) % sp; }, "rgba(255,255,255,0.16)", 28); bodyText(c, `${pg + 1} / ${sp}`, x + 92, y + 28, 15, SOFT); btn(c, x + 120, y + 14, 34, "›", () => { modal.page = (pg + 1) % sp; }, "rgba(255,255,255,0.16)", 28); }
      st.slice(pg * 14, pg * 14 + 14).forEach((p, n) => {
        const yy = y + 70 + n * 30;
        if (n % 2 === 0) { c.fillStyle = "rgba(255,255,255,0.05)"; c.fillRect(x + 16, yy - 13, w - 32, 28); }
        bodyText(c, p.name, x + 30, yy, 15, "#ffffff", "left", 190);
        bodyText(c, Sim.rank(p) + (p.psych ? " · psy" : "") + (p.surgeon ? " · surg" : ""), x + 230, yy, 15, PINK, "left", 150);
        bodyText(c, stars(p.skill), x + 390, yy, 15, GOLD, "left");
        const where = p.state === "course" ? "Course" : p.state === "class" ? "In class" : p.state === "rest" ? "Break" : p.job ? (p.role === "receptionist" ? "Reception" : Sim.roomById(p.job) ? ROOMS[Sim.roomById(p.job).type].short : "") : p.role === "handyman" ? (p.task ? "Working" : "Idle") : "Free";
        bodyText(c, where, x + 500, yy, 15, SOFT, "left", 132);
        bodyText(c, `${Math.round((1 - p.fatigue) * 100)}%`, x + 612, yy, 15, p.fatigue > 0.7 ? "#ff9a8a" : "#8fd8a8", "left");
        bodyText(c, p.morale < 0.4 ? "☹" : p.morale > 0.7 ? "☺" : "–", x + 668, yy, 17, p.morale < 0.4 ? "#ff9a8a" : "#8fd8a8", "left");
        bodyText(c, `$${U.fmt(p.wage)}`, x + 700, yy, 15, SOFT, "left");
        btn(c, x + w - 80, yy - 12, 56, "Find", () => { sel = { p }; R.centerOn(p.x, p.y); modal = null; }, "rgba(255,255,255,0.16)", 24);
      });
      close(x + w - 44, y + 12);
    } else if (modal.kind === "hospital") {
      const x = W / 2 - 430, y = 62, w = 860, h = 580, L = Sim.level();
      panel(c, x, y, w, h);
      txt(c, "BEDSIDE MANOR", W / 2, y + 30, 30, GOLD);
      bodyText(c, `${L.name} · ${D.DIFF[S.diff].name} · ${L.months ? `${S.history.length} of ${L.months} months` : `month ${S.history.length + 1}`}`, W / 2, y + 58, 16, SOFT);
      const TABS = [["overview", "OVERVIEW"], ["money", "BANK & PRICES"], ["policy", "POLICY"], ["casebook", "CASEBOOK"], ["research", "RESEARCH"]];
      TABS.forEach(([k, label], n) => btn(c, x + 34 + n * 160, y + 76, 152, label, () => { modal.tab = k; }, modal.tab === k ? "rgba(59,179,168,0.95)" : "rgba(255,255,255,0.14)", 30));
      const ty = y + 126;
      if (modal.tab === "overview") {
        bodyText(c, "GOALS", x + 40, ty, 18, GOLD, "left");
        Sim.goals().forEach(([label, v, g], n) => {
          const yy = ty + 28 + n * 26, ok = v >= g, money = label === "Bank balance";
          bodyText(c, (ok ? "✔ " : "• ") + label, x + 40, yy, 16, ok ? "#8fd8a8" : "#ffffff", "left");
          bodyText(c, `${money ? "$" : ""}${U.fmt(v)} / ${money ? "$" : ""}${U.fmt(g)}`, x + 380, yy, 16, SOFT, "right");
        });
        if (L.sandbox) wrap(c, `Sandbox: no goals and no time limit. ${L.bankrupt ? "Bankruptcy still closes the hospital." : "The bank never closes the hospital."}`, x + 40, ty + 30, 360, 22, 16, SOFT);
        else bodyText(c, `Lost if more than ${L.maxCollapse} patients collapse (${S.stats.collapsed} so far)`, x + 40, ty + 112, 14, S.stats.collapsed > L.maxCollapse * 0.7 ? "#ff9a8a" : SOFT, "left", 360);
        const st = S.stats;
        bodyText(c, "PATIENTS", x + 40, ty + 150, 18, GOLD, "left");
        [["Arrived", st.arrived], ["Cured", st.cured], ["Treatment failed", st.failed], ["Gave up and left", st.left], ["Collapsed", st.collapsed]].forEach(([l, v], n) => {
          bodyText(c, l, x + 40, ty + 178 + n * 25, 16, "#ffffff", "left"); bodyText(c, U.fmt(v), x + 380, ty + 178 + n * 25, 16, SOFT, "right");
        });
        bodyText(c, "MONEY THIS MONTH", x + 470, ty, 18, GOLD, "left");
        const mi = S.month.in, mo = S.month.out;
        const rows = [["Treatments", mi.treatment || 0], ["Food & drinks", (mi.drinks || 0) + (mi.food || 0)], ["Bonuses", mi.bonus || 0], ["Building", -(mo.build || 0)], ["Wages", -(mo.wages || 0)], ["Upkeep", -(mo.upkeep || 0)],
          ["Heating", -(mo.heating || 0)], ["Courses", -(mo.training || 0)], ["Interest & fines", -((mo.interest || 0) + (mo.fines || 0))]];
        rows.forEach(([l, v], n) => { bodyText(c, l, x + 470, ty + 28 + n * 24, 15, "#ffffff", "left"); bodyText(c, `${v < 0 ? "-" : "+"}$${U.fmt(Math.abs(v))}`, x + 820, ty + 28 + n * 24, 15, v < 0 ? "#ff9a8a" : "#8fd8a8", "right"); });
        const net = rows.reduce((a, r) => a + r[1], 0);
        bodyText(c, "Balance", x + 470, ty + 28 + rows.length * 24, 16, GOLD, "left"); bodyText(c, `${net < 0 ? "-" : "+"}$${U.fmt(Math.abs(net))}`, x + 820, ty + 28 + rows.length * 24, 16, net < 0 ? "#ff9a8a" : "#8fd8a8", "right");
        if (S.history.length) { const hm = S.history[S.history.length - 1]; bodyText(c, `Last month: ${hm.cured} cured, ${sum(hm.in) - sum(hm.out) >= 0 ? "+" : "-"}$${U.fmt(Math.abs(sum(hm.in) - sum(hm.out)))}`, x + 470, ty + 296, 15, SOFT, "left"); }
        const kn = Sim.knownDiseases(), miss = new Set(); for (const k of kn) for (const q of DIS[k].op ? ["ward", DIS[k].cure] : [DIS[k].cure]) if (!Sim.roomsOf(q).length) miss.add(ROOMS[q].name);
        bodyText(c, `AILMENTS SO FAR: ${kn.length} of ${L.diseases.length}`, x + 40, ty + 344, 18, GOLD, "left");
        wrap(c, miss.size ? `Still without a cure here – build: ${[...miss].join(", ")}.` : "Every ailment that has turned up so far can be cured here. The CASEBOOK has the details.", x + 40, ty + 370, w - 80, 20, 15, miss.size ? "#ffb0a4" : "#8fd8a8");
      } else if (modal.tab === "money") {
        bodyText(c, "THE BANK", x + 40, ty, 18, GOLD, "left");
        wrap(c, `The bank lends up to $${U.fmt(L.loanMax)} at 1.2 % interest a month. Interest is paid every day.`, x + 40, ty + 30, 360, 20, 15, "#ffffff");
        bodyText(c, `Loan: $${U.fmt(S.loan)} of $${U.fmt(L.loanMax)}`, x + 40, ty + 100, 18, S.loan ? "#ffd27a" : SOFT, "left");
        btn(c, x + 40, ty + 124, 170, "Borrow $5,000", () => { const v = Sim.borrow(5000); if (v) { A.sfx("coin"); toast(`Borrowed $${U.fmt(v)}`); } else { A.sfx("deny"); toast("The bank says no more"); } }, undefined, 34);
        btn(c, x + 220, ty + 124, 170, "Repay $5,000", () => { const v = Sim.repay(5000); if (v) { A.sfx("tool"); toast(`Repaid $${U.fmt(v)}`); } else { A.sfx("deny"); toast("Nothing to repay"); } }, "rgba(255,255,255,0.16)", 34);
        bodyText(c, "PRICES", x + 470, ty, 18, GOLD, "left");
        wrap(c, "What patients pay for every visit and treatment. Higher prices bring in more money but fewer patients, and cured patients praise the hospital less.", x + 470, ty + 30, 350, 20, 15, "#ffffff");
        bodyText(c, `${Math.round(S.charge * 100)} % of the usual price`, x + 645, ty + 130, 22, S.charge > 1.25 ? "#ff9a8a" : S.charge < 0.85 ? "#8fd8a8" : GOLD);
        btn(c, x + 470, ty + 116, 50, "–", () => { S.charge = Math.max(0.5, Math.round((S.charge - 0.1) * 10) / 10); }, "rgba(255,255,255,0.16)", 30);
        btn(c, x + 770, ty + 116, 50, "+", () => { S.charge = Math.min(2, Math.round((S.charge + 0.1) * 10) / 10); }, "rgba(255,255,255,0.16)", 30);
        bodyText(c, "SOME PRICES AT THIS LEVEL", x + 470, ty + 190, 16, GOLD, "left");
        Sim.knownDiseases().slice(0, 10).forEach((k, n) => { bodyText(c, DIS[k].name, x + 470, ty + 218 + n * 21, 14, "#ffffff", "left", 220); bodyText(c, `$${U.fmt(Sim.cureFee(k))}`, x + 820, ty + 218 + n * 21, 14, GOLD, "right"); });
        bodyText(c, `GP $${Sim.fee(80)} · Examination $${Sim.fee(120)} · Heart $${Sim.fee(160)} · Bones $${Sim.fee(220)} · Brain $${Sim.fee(300)}`, x + 40, ty + 200, 14, SOFT, "left", 390);
        bodyText(c, "Prices for single ailments are set in the CASEBOOK.", x + 40, ty + 226, 14, SOFT, "left", 390);
      } else if (modal.tab === "casebook") {
        const kn = Sim.knownDiseases(), RP = 12, n0 = Math.max(1, Math.ceil(kn.length / RP)), pg = Math.min(modal.page || 0, n0 - 1);
        const X = [40, 280, 452, 506, 560, 640]; ["Ailment", "Treatment", "Cured", "Lost", "Price", ""].forEach((h0, n) => bodyText(c, h0, x + X[n], ty, 14, GOLD, "left"));
        let tip = null;
        kn.slice(pg * RP, pg * RP + RP).forEach((k, n) => {
          const yy = ty + 26 + n * 27, dd = DIS[k], b = S.book[k] || { c: 0, f: 0 }, pr = Sim.price(k), has = (dd.op ? ["ward", dd.cure] : [dd.cure]).every((q) => Sim.roomsOf(q).length);
          if (n % 2 === 0) { c.fillStyle = "rgba(255,255,255,0.05)"; c.fillRect(x + 28, yy - 13, w - 56, 26); }
          if (inRect(I.mouse, x + 28, yy - 13, w - 56, 26)) tip = dd;
          bodyText(c, dd.name, x + X[0], yy, 15, "#ffffff", "left", 232); bodyText(c, (dd.op ? "Ward + " : "") + ROOMS[dd.cure].short, x + X[1], yy, 14, has ? SOFT : "#ff9a8a", "left", 165);
          bodyText(c, String(b.c), x + X[2] + 34, yy, 15, "#8fd8a8", "right"); bodyText(c, String(b.f), x + X[3] + 28, yy, 15, b.f ? "#ff9a8a" : SOFT, "right"); bodyText(c, `$${U.fmt(Sim.cureFee(k))}`, x + X[4], yy, 15, GOLD, "left");
          btn(c, x + X[5], yy - 11, 30, "–", () => { S.prices[k] = Math.max(0.5, Math.round((pr - 0.1) * 10) / 10); }, "rgba(255,255,255,0.16)", 22);
          bodyText(c, `${Math.round(pr * 100)} %`, x + X[5] + 64, yy, 14, pr > 1.25 ? "#ff9a8a" : pr < 0.85 ? "#8fd8a8" : "#ffffff");
          btn(c, x + X[5] + 98, yy - 11, 30, "+", () => { S.prices[k] = Math.min(2, Math.round((pr + 0.1) * 10) / 10); }, "rgba(255,255,255,0.16)", 22);
        });
        if (n0 > 1) { btn(c, x + w - 82, ty + 8, 30, "‹", () => { modal.page = (pg - 1 + n0) % n0; }, "rgba(255,255,255,0.16)", 26); btn(c, x + w - 48, ty + 8, 30, "›", () => { modal.page = (pg + 1) % n0; }, "rgba(59,179,168,0.9)", 26); bodyText(c, `${pg + 1} / ${n0}`, x + w - 50, ty + 46, 13, SOFT); }
        wrap(c, tip ? tip.text : "Point at an ailment to read about it. Patients grumble about high prices, and some refuse to pay a bill far above the usual.", x + 40, ty + 372, w - 80, 20, 15, tip ? "#ffffff" : SOFT);
      } else if (modal.tab === "policy") {
        bodyText(c, "GUESSING THE CURE", x + 40, ty, 18, GOLD, "left");
        wrap(c, "When there is nothing left to examine, the doctors guess the cure if they are at least this sure. Below that the patient is sent home.", x + 40, ty + 30, 380, 20, 15, "#ffffff");
        bodyText(c, `${Math.round(S.policy.guess * 100)} % sure`, x + 230, ty + 130, 22, GOLD);
        btn(c, x + 40, ty + 116, 50, "–", () => { S.policy.guess = Math.max(0.3, Math.round((S.policy.guess - 0.05) * 100) / 100); }, "rgba(255,255,255,0.16)", 30);
        btn(c, x + 370, ty + 116, 50, "+", () => { S.policy.guess = Math.min(0.95, Math.round((S.policy.guess + 0.05) * 100) / 100); }, "rgba(255,255,255,0.16)", 30);
        bodyText(c, "BREAKS", x + 470, ty, 18, GOLD, "left");
        wrap(c, "Staff go to the staff room when their energy falls below this. Earlier breaks keep them fresh and happy, later ones keep the rooms open.", x + 470, ty + 30, 350, 20, 15, "#ffffff");
        bodyText(c, `below ${Math.round(S.policy.rest * 100)} % energy`, x + 645, ty + 130, 22, GOLD);
        btn(c, x + 470, ty + 116, 50, "–", () => { S.policy.rest = Math.max(0.1, Math.round((S.policy.rest - 0.05) * 100) / 100); }, "rgba(255,255,255,0.16)", 30);
        btn(c, x + 770, ty + 116, 50, "+", () => { S.policy.rest = Math.min(0.6, Math.round((S.policy.rest + 0.05) * 100) / 100); }, "rgba(255,255,255,0.16)", 30);
        wrap(c, "Tip: patients in a queue can be moved to the front with \"Treat first\" in their window – handy in an emergency or an epidemic.", x + 40, ty + 220, w - 80, 22, 16, SOFT);
      } else if (modal.tab === "research") {
        const g = Sim.researchGoal(), rs = S.research;
        bodyText(c, "RESEARCH LAB", x + 40, ty, 18, GOLD, "left");
        const lab = Sim.roomOffered("research");
        if (!lab) wrap(c, "There is no research at this hospital – everything it needs is already known.", x + 40, ty + 34, w - 80, 22, 17, "#ffffff");
        else {
          const has = Sim.roomsOf("research").length;
          wrap(c, has ? "A doctor in the Research Lab works through the list below. Skilled doctors and a bookshelf in the lab speed things up." : "Build a Research Lab and send a doctor there. Rooms that are not invented yet are worked out first, then the treatments get better.", x + 40, ty + 34, w - 80, 22, 16, "#ffffff");
          bodyText(c, g ? (g.kind === "room" ? `Now: inventing the ${ROOMS[g.type].name}` : g.kind === "cure" ? "Now: better treatments (+4 %)" : "Now: quicker diagnosis (+4 %)") : "Everything has been researched.", x + 40, ty + 96, 18, GOLD, "left");
          if (g) bar(c, x + 40, ty + 116, 400, Math.min(1, rs.pts / g.need), "#6ab8ff", `${Math.floor(rs.pts)} / ${g.need}`);
          bodyText(c, "INVENTED", x + 40, ty + 170, 16, GOLD, "left");
          (L.locked || []).forEach((t, n) => bodyText(c, (rs.done[t] ? "✔ " : "• ") + ROOMS[t].name, x + 40 + (n % 2) * 220, ty + 198 + Math.floor(n / 2) * 24, 15, rs.done[t] ? "#8fd8a8" : "#ffffff", "left"));
          bodyText(c, `Treatments: +${Math.round(rs.cure * 100)} % · Diagnosis: +${Math.round(rs.diag * 100)} %`, x + 470, ty + 198, 16, SOFT, "left");
        }
      }
      close(x + w - 44, y + 12);
    } else if (modal.kind === "menu") {
      const x = W / 2 - 180, y = 200, w = 360, h = 300;
      panel(c, x, y, w, h);
      txt(c, "PAUSED", W / 2, y + 36, 34, GOLD);
      btn(c, x + 40, y + 76, w - 80, "Continue", () => { modal = null; }, undefined, 38);
      btn(c, x + 40, y + 124, w - 80, "Save the game", () => { saveGame(); modal = null; }, undefined, 38);
      btn(c, x + 40, y + 172, w - 80, "Options", () => { modal = null; UI.go("options", { back: "play" }); }, undefined, 38);
      btn(c, x + 40, y + 220, w - 80, "Save and quit", () => { saveGame(true); modal = null; UI.go("title"); }, "rgba(200,80,80,0.9)", 38);
    } else if (modal.kind === "won" || modal.kind === "lost") {
      const x = W / 2 - 360, y = 140, w = 720, h = 420, won = modal.kind === "won", L = Sim.level(), next = S.custom ? null : D.LEVELS[S.level + 1];
      panel(c, x, y, w, h);
      txt(c, won ? "LEVEL COMPLETE!" : "THE HOSPITAL IS CLOSED", W / 2, y + 50, 42, won ? GOLD : "#ff9a8a");
      wrap(c, won ? `The people of ${L.name} are healthier than they have been for years. The board of trustees is delighted.` + (next ? ` They have bought a bigger place in ${next.name}.` : " You have run every hospital in the county – a legend!") : S.lostWhy, x + 40, y + 104, w - 80, 26, 20, "#ffffff");
      [["Patients cured", S.stats.cured], ["Reputation", Math.round(S.rep)], ["Bank balance", "$" + U.fmt(S.money)], ["Score", U.fmt(score())]].forEach(([l, v], n) => {
        bodyText(c, l, x + 140, y + 200 + n * 32, 19, SOFT, "left"); bodyText(c, String(v), x + w - 140, y + 200 + n * 32, 19, "#ffffff", "right");
      });
      if (won) {
        btn(c, x + 30, y + h - 64, 210, "Keep playing", () => { modal = null; Sim.S.won = false; Sim.S.endless = true; }, "rgba(255,255,255,0.18)", 40);
        if (next) btn(c, x + 255, y + h - 64, 210, `On to ${next.name}`, () => { startLevel(S.level + 1, S.diff); }, undefined, 40);
        btn(c, x + w - 240, y + h - 64, 210, "Highscore", () => { modal = null; try { localStorage.removeItem(SAVE); } catch (e) { /* storage */ } if (G.run) UI.finishRun(); else UI.go("title"); }, "rgba(255,255,255,0.18)", 40);
      } else {
        btn(c, x + 60, y + h - 64, 260, "Try again", () => { startLevel(S.level, S.diff, S.custom); }, undefined, 40);
        btn(c, x + w - 320, y + h - 64, 260, "Back to the title", () => { modal = null; try { localStorage.removeItem(SAVE); } catch (e) { /* storage */ } UI.go("title"); }, "rgba(255,255,255,0.18)", 40);
      }
    } else if (modal.kind === "intro") {
      const L = Sim.level(), x = W / 2 - 400, y = 100, w = 800, h = 500;
      panel(c, x, y, w, h);
      txt(c, L.name.toUpperCase(), W / 2, y + 44, 40, GOLD);
      wrap(c, L.intro, x + 40, y + 92, w - 80, 25, 18, "#ffffff");
      bodyText(c, L.sandbox ? "SANDBOX – no goals, no time limit" : `GOALS – within ${L.months} months:`, x + 40, y + 258, 19, GOLD, "left");
      Sim.goals().forEach(([label, , g], n) => bodyText(c, `• ${label}: ${label === "Bank balance" ? "$" : ""}${U.fmt(g)}`, x + 60, y + 288 + n * 27, 17, "#ffffff", "left"));
      bodyText(c, `Starting money: $${U.fmt(S.money)} · ${D.DIFF[S.diff].name}`, x + 40, y + 380, 16, SOFT, "left");
      const ev = L.events, on = [ev.emergency && "emergencies", ev.vip && "visitors", ev.epidemic && "epidemics", ev.quake && "earthquakes", ev.demands && "pay demands", L.locked.length && "research"].filter(Boolean);
      bodyText(c, L.sandbox ? `Switched on: ${on.join(", ") || "nothing – a quiet life"}.` : `Expect: ${on.join(", ")}. The hospital closes if more than ${L.maxCollapse} patients collapse.`, x + 40, y + 406, 15, SOFT, "left", w - 80);
      btn(c, W / 2 - 130, y + h - 62, 260, "Open the doors", () => { modal = null; say("welcome"); }, undefined, 44);
    } else if (modal.kind === "fax") {
      const f = S.fax[0]; if (!f) { modal = null; return; }
      const x = W / 2 - 330, y = 170, w = 660, h = 330;
      panel(c, x, y, w, h);
      c.fillStyle = "rgba(255,255,255,0.06)"; c.fillRect(x + 24, y + 70, w - 48, 170);
      txt(c, f.title, W / 2, y + 40, 32, f.kind === "info" ? GOLD : "#ff9a8a");
      const long = f.text.length > 330; wrap(c, f.text, x + 44, y + (long ? 92 : 98), w - 88, long ? 20 : 25, long ? 14.5 : 18, "#ffffff");
      if (f.no) {
        btn(c, x + 50, y + h - 66, 260, f.yes, () => { Sim.answerFax(true); modal = null; }, undefined, 42);
        btn(c, x + w - 310, y + h - 66, 260, f.no, () => { Sim.answerFax(false); modal = null; }, "rgba(255,255,255,0.18)", 42);
      } else btn(c, W / 2 - 130, y + h - 66, 260, f.yes || "OK", () => { Sim.answerFax(true); modal = null; }, undefined, 42);
    } else if (modal.kind === "newgame") {
      const x = W / 2 - 470, y = 70, w = 940, h = 560, top = unlocked();
      panel(c, x, y, w, h);
      txt(c, "CHOOSE A HOSPITAL", W / 2, y + 40, 36, GOLD);
      D.LEVELS.forEach((L, n) => {
        const cw = 214, ch = 158, cx = x + 24 + (n % 4) * (cw + 12), cy = y + 72 + Math.floor(n / 4) * (ch + 10), open = n <= top, on = modal.level === n;
        c.fillStyle = on ? "rgba(59,179,168,0.35)" : "rgba(255,255,255,0.07)"; c.beginPath(); c.roundRect(cx, cy, cw, ch, 12); c.fill();
        if (on) { c.strokeStyle = TEAL; c.lineWidth = 3; c.stroke(); }
        c.globalAlpha = open ? 1 : 0.45;
        bodyText(c, `${n + 1}. ${L.name}`, cx + cw / 2, cy + 22, 18, open ? GOLD : SOFT, "center", cw - 16);
        const g = L.goals, size = L.map.b[2] * L.map.b[3];
        [`Cure ${g.cured} · reputation ${g.rep}`, `$${U.fmt(g.money)} in ${L.months} months`, `${L.rooms.length} kinds of rooms, ${L.locked.length || "none"} to research`, `${L.diseases.length} ailments · ${size < 500 ? "small" : size < 1000 ? "medium" : size < 1600 ? "large" : size < 2000 ? "huge" : "enormous"} building`,
          [L.events.epidemic && "epidemics", L.events.quake && "earthquakes"].filter(Boolean).join(" & ") || "a gentle start"].forEach((t, k) => bodyText(c, t, cx + cw / 2, cy + 47 + k * 19, 13, "#ffffff", "center", cw - 14));
        c.globalAlpha = 1;
        if (!open) bodyText(c, "Finish the hospital before", cx + cw / 2, cy + 144, 12.5, "#ff9a8a");
        buttons.push({ x: cx, y: cy, w: cw, h: ch, act: () => { if (open) modal.level = n; else A.sfx("deny"); } });
      });
      {
        // the eighth card: the sandbox
        const cw = 214, ch = 158, cx = x + 24 + 3 * (cw + 12), cy = y + 72 + ch + 10, hov = inRect(I.mouse, cx, cy, cw, ch);
        c.fillStyle = hov ? "rgba(242,193,78,0.45)" : "rgba(242,193,78,0.25)"; c.beginPath(); c.roundRect(cx, cy, cw, ch, 12); c.fill();
        bodyText(c, "Sandbox", cx + cw / 2, cy + 22, 18, GOLD); ["Your own rules: no goals,", "no time limit, every room", "and every ailment,", "buildings up to colossal"].forEach((t, k) => bodyText(c, t, cx + cw / 2, cy + 52 + k * 20, 13.5, "#ffffff"));
        buttons.push({ x: cx, y: cy, w: cw, h: ch, act: () => { modal = { kind: "sandbox", t: 0, o: sandboxOpts(), diff: modal.diff }; } });
      }
      bodyText(c, "DIFFICULTY", W / 2, y + 428, 16, GOLD);
      ["easy", "normal", "hard"].forEach((k, n) => btn(c, W / 2 - 300 + n * 205, y + 444, 190, D.DIFF[k].name, () => { modal.diff = k; }, modal.diff === k ? "rgba(59,179,168,0.95)" : "rgba(255,255,255,0.14)", 34));
      btn(c, x + 40, y + h - 64, 200, "Back", () => { modal = null; UI.go("title"); }, "rgba(255,255,255,0.18)", 42);
      btn(c, x + w - 300, y + h - 64, 260, "Start", () => { startLevel(modal.level, modal.diff); }, undefined, 42);
    } else if (modal.kind === "sandbox") {
      const x = W / 2 - 480, y = 40, w = 960, h = 640, o = modal.o, SB = D.SANDBOX;
      panel(c, x, y, w, h);
      txt(c, "SANDBOX", W / 2, y + 38, 36, GOLD);
      bodyText(c, "Your own hospital: no goals, no time limit – set it up the way you like.", W / 2, y + 72, 16, SOFT);
      const LV4 = ["Off", "Rare", "Normal", "Often"], OFFON = ["Off", "On"];
      const rows = [
        ["Hospital size", "size", SB.sizes.map((z) => z.name)],
        ["Starting money", "money", SB.money.map((v) => "$" + (v >= 1e6 ? v / 1e6 + "M" : v / 1000 + "k"))],
        ["Reputation", "rep", SB.rep.map(String)],
        ["Patients", "patients", ["Few", "Normal", "Many", "Crowds"]],
        ["Ailments", "ailments", ["One by one", "All at once"]],
        ["Research needed", "research", ["No", "Yes"]],
        ["Emergencies", "emergency", LV4], ["Visitors", "vip", LV4], ["Epidemics", "epidemic", LV4], ["Earthquakes", "quake", LV4],
        ["Pay demands", "demands", OFFON], ["Winter", "winter", OFFON], ["Bankruptcy", "bankrupt", ["Never", "Can happen"]],
      ];
      rows.forEach(([label, k, opts], n) => {
        const yy = y + 96 + n * 33;
        bodyText(c, label, x + 40, yy + 15, 17, "#ffffff", "left", 200);
        const bw = Math.min(150, (w - 300) / opts.length - 8);
        opts.forEach((t, i) => btn(c, x + 250 + i * (bw + 8), yy, bw, t, () => { o[k] = i; }, o[k] === i ? "rgba(59,179,168,0.95)" : "rgba(255,255,255,0.12)", 28));
      });
      const yd = y + 96 + rows.length * 33 + 8;
      bodyText(c, "Difficulty", x + 40, yd + 15, 17, "#ffffff", "left");
      ["easy", "normal", "hard"].forEach((k, i) => btn(c, x + 250 + i * 158, yd, 150, D.DIFF[k].name, () => { modal.diff = k; }, modal.diff === k ? "rgba(59,179,168,0.95)" : "rgba(255,255,255,0.12)", 30));
      btn(c, x + 40, y + h - 60, 200, "Back", () => { modal = { kind: "newgame", t: 0, level: unlocked(), diff: modal.diff }; }, "rgba(255,255,255,0.18)", 42);
      btn(c, W / 2 - 110, y + h - 60, 220, "Defaults", () => { modal.o = Object.assign({}, D.SANDBOX.defaults); }, "rgba(255,255,255,0.18)", 42);
      btn(c, x + w - 300, y + h - 60, 260, "Open the sandbox", () => { saveSandbox(o); startLevel(-1, modal.diff, Sim.sandboxLevel(o)); }, undefined, 42);
    }
  }

  // levels: the highest one the player may start, and starting one
  function unlocked() { try { return Math.min(D.LEVELS.length - 1, +(localStorage.getItem(SAVE + ".levels") || 0)); } catch (e) { return 0; } }
  function unlock(n) { try { if (n > unlocked()) localStorage.setItem(SAVE + ".levels", String(Math.min(D.LEVELS.length - 1, n))); } catch (e) { /* storage */ } }
  // the sandbox settings are remembered between games
  function sandboxOpts() { try { return Object.assign({}, D.SANDBOX.defaults, JSON.parse(localStorage.getItem(SAVE + ".sandbox") || "{}")); } catch (e) { return Object.assign({}, D.SANDBOX.defaults); } }
  function saveSandbox(o) { try { localStorage.setItem(SAVE + ".sandbox", JSON.stringify(o)); } catch (e) { /* storage */ } }
  function startLevel(level, diff, custom) {
    Sim.newGame(level, diff, custom || null); R.invalidate(); centre();
    modal = { kind: "intro", t: 0 }; tool = null; cat = "corridor"; sel = null; speed = 1; paused = false; tick = [];
  }

  /* ---------- the world: hover, ghosts, room drafts ---------- */
  function rectFrom(a, b) { const i0 = Math.min(a.i, b.i), j0 = Math.min(a.j, b.j); return { i0, j0, w: Math.abs(a.i - b.i) + 1, h: Math.abs(a.j - b.j) + 1 }; }
  // the perimeter edge of the draft room nearest to the mouse
  function doorEdge(rc, ti, tj) {
    let best = null, bd = 1e9;
    const consider = (side, i, j, mx, my) => { const d = Math.hypot(mx - ti, my - tj); if (d < bd) { bd = d; best = { side, i, j }; } };
    for (let i = rc.i0; i < rc.i0 + rc.w; i++) { consider("n", i, rc.j0, i + 0.5, rc.j0); consider("s", i, rc.j0 + rc.h - 1, i + 0.5, rc.j0 + rc.h); }
    for (let j = rc.j0; j < rc.j0 + rc.h; j++) { consider("w", rc.i0, j, rc.i0, j + 0.5); consider("e", rc.i0 + rc.w - 1, j, rc.i0 + rc.w, j + 0.5); }
    return bd < 2.5 ? best : null;
  }
  function edgeLine(c, side, i, j, col, lw) {
    const pts = { n: [[i, j], [i + 1, j]], s: [[i, j + 1], [i + 1, j + 1]], w: [[i, j], [i, j + 1]], e: [[i + 1, j], [i + 1, j + 1]] }[side];
    const a = R.toScreen(...pts[0]), b = R.toScreen(...pts[1]);
    c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.lineCap = "butt";
  }
  function under(c) {
    const S = Sim.S;
    if (sel && sel.r) R.tileRect(c, sel.r.i0, sel.r.j0, sel.r.w, sel.r.h, "rgba(255,230,120,0.18)");
    const brr = building();
    if (brr && !(tool && tool.room)) R.tileOutline(c, brr.i0, brr.j0, brr.w, brr.h, "rgba(255,220,120,0.8)", 2);
    if (!tool) {
      if (hoverTile && !overUI(I.mouse)) { const r = Sim.roomAt(hoverTile.i, hoverTile.j); if (r) R.tileOutline(c, r.i0, r.j0, r.w, r.h, "rgba(255,255,255,0.35)", 2); }
      return;
    }
    if (tool.kind === "room") {
      const rc = tool.phase === "door" ? tool.rc : drag ? rectFrom(drag.a, drag.b) : hoverTile ? { i0: hoverTile.i, j0: hoverTile.j, w: 1, h: 1 } : null;
      if (!rc) return;
      const chk = Sim.checkRoom(tool.type, rc.i0, rc.j0, rc.w, rc.h);
      const okc = chk.ok || (!drag && tool.phase !== "door");
      R.tileRect(c, rc.i0, rc.j0, rc.w, rc.h, okc ? "rgba(90,220,190,0.35)" : "rgba(240,90,90,0.38)");
      R.tileOutline(c, rc.i0, rc.j0, rc.w, rc.h, okc ? "rgba(140,255,225,0.9)" : "rgba(255,120,120,0.9)", 2);
      if (drag || tool.phase === "door") {
        const [sx, sy] = R.toScreen(rc.i0 + rc.w / 2, rc.j0 + rc.h / 2);
        bodyText(c, `${rc.w} x ${rc.h}${chk.cost ? " · $" + U.fmt(chk.cost) : ""}`, sx, sy - 10, 16, "#ffffff");
        if (!chk.ok) bodyText(c, chk.why, sx, sy + 12, 15, "#ffb0a8");
      }
      if (tool.phase === "door") {
        // all possible door places, the one under the mouse in bright
        for (let i = rc.i0; i < rc.i0 + rc.w; i++) { for (const [s, j] of [["n", rc.j0], ["s", rc.j0 + rc.h - 1]]) if (Sim.doorOk(rc, s, i, j)) edgeLine(c, s, i, j, "rgba(255,255,255,0.35)", 3); }
        for (let j = rc.j0; j < rc.j0 + rc.h; j++) { for (const [s, i] of [["w", rc.i0], ["e", rc.i0 + rc.w - 1]]) if (Sim.doorOk(rc, s, i, j)) edgeLine(c, s, i, j, "rgba(255,255,255,0.35)", 3); }
        if (tool.door) edgeLine(c, tool.door.side, tool.door.i, tool.door.j, Sim.doorOk(rc, tool.door.side, tool.door.i, tool.door.j) ? "#ffe070" : "#ff7070", 6);
      }
    }
    if (tool.kind === "obj" && hoverTile) {
      const o = ghostObj();
      if (tool.room) { const br = Sim.roomById(tool.room); if (br) R.tileOutline(c, br.i0, br.j0, br.w, br.h, "rgba(255,220,120,0.8)", 2); }
      const chk = Sim.checkObj(o.type, o.i, o.j, o.turn, objOpt()), [fw, fh] = Sim.foot(o);
      R.tileRect(c, o.i, o.j, fw, fh, chk.ok ? "rgba(90,220,190,0.35)" : "rgba(240,90,90,0.4)");
      const sp = ["p", "s", "s2"].map((w) => Sim.spot(o, w)); for (const q of sp) if (q && !q.on) R.tileRect(c, Math.floor(q.x), Math.floor(q.y), 1, 1, "rgba(255,255,255,0.15)");
    }
    void S;
  }
  function objOpt() { return tool && tool.room ? { room: Sim.roomById(tool.room) } : {}; }
  function ghostObj() { const d = OBJ[tool.type], [fw, fh] = tool.turn ? [d.fh, d.fw] : [d.fw, d.fh]; return { type: tool.type, i: hoverTile.i - Math.floor((fw - 1) / 2), j: hoverTile.j - Math.floor((fh - 1) / 2), turn: !!tool.turn }; }
  function over(c, t) {
    if (tool && tool.kind === "obj" && hoverTile && !overUI(I.mouse)) {
      const o = ghostObj(), chk = Sim.checkObj(o.type, o.i, o.j, o.turn, objOpt());
      c.globalAlpha = 0.75; R.objDraw(c, Object.assign({ wear: 0, water: 1 }, o), t, R.cam.z); c.globalAlpha = 1;
      if (!chk.ok) { const [sx, sy] = R.toScreen(o.i + 0.5, o.j + 0.5); bodyText(c, chk.why, sx, sy - 70, 15, "#ffb0a8"); }
    }
  }
  function overUI(m) {
    if (m.y < TOP || m.y > H - BAR) return true;
    const its = items(); if (its.length) { const r0 = itemRect(0), r1 = itemRect(its.length - 1); if (inRect(m, r0.x - 6, r0.y - 6, (pages() > 1 ? 1276 : r1.x + r1.w) - r0.x + 12, r0.h + 12)) return true; }
    if (sel && inRect(m, PX, PY, PW, 334)) return true;
    if (!Sim.S.stepsDone && inRect(m, 10, TOP + 10, 290, 200)) return true;
    if (inRect(m, W - 280, TOP + 10, 270, 98)) return true;
    const S = Sim.S, nev = (S.emerg ? 1 : 0) + (S.epi ? 1 : 0) + (S.vip ? 1 : 0) + (Sim.winter() ? 1 : 0);
    if (nev && inRect(m, Math.max(S.stepsDone ? 10 : 310, W / 2 - nev * 118), TOP + 8, nev * 236, 40)) return true;
    if (building() && inRect(m, 6, H - BAR - 96 - 74, 620, 60)) return true;
    return false;
  }

  /* ---------- input ---------- */
  function setTool(t) { tool = t; drag = null; if (t) A.sfx("tool"); }
  function clickWorld(m) {
    const S = Sim.S;
    if (!hoverTile) return;
    // furnishing a new room: a click on one of its pieces picks it up again
    const br = building(), here = Sim.objAt(hoverTile.i, hoverTile.j);
    if (br && here && here.room === br.id && (!tool || tool.kind === "obj")) {
      const t = Sim.pickUp(here); if (t) { setTool({ kind: "obj", type: t.type, turn: t.turn, room: br.id }); R.invalidate(); }
      return;
    }
    if (tool && tool.kind === "obj") {
      const o = ghostObj(), res = Sim.placeObj(o.type, o.i, o.j, o.turn, objOpt());
      if (res.ok) {
        A.sfx("build"); R.invalidate();
        if (!res.free) R.text(o.i + 0.5, o.j + 0.5, `-$${OBJ[o.type].cost}`, "#ff9a8a");
        // a required piece: go on with the next missing one
        if (res.free && tool.room) { const r = Sim.roomById(tool.room), nx = Sim.needs(r).find((n) => n.have < n.want); setTool(nx ? { kind: "obj", type: nx.type, turn: false, room: r.id } : null); }
      } else { A.sfx("deny"); toast(res.why); }
      return;
    }
    if (tool && tool.kind === "sell") {
      const o = Sim.objAt(hoverTile.i, hoverTile.j);
      if (o && Sim.canSell(o)) { Sim.sellObj(o); A.sfx("demolish"); R.text(o.i + 0.5, o.j + 0.5, `+$${OBJ[o.type].cost / 2}`, "#9fe08a"); }
      else if (Sim.roomAt(hoverTile.i, hoverTile.j)) { sel = { r: Sim.roomAt(hoverTile.i, hoverTile.j) }; toast("Rooms are sold in their window"); }
      return;
    }
    if (tool && tool.kind === "room" && tool.phase === "door") {
      if (!tool.door) return;
      const rc = tool.rc, res = Sim.buildRoom(tool.type, rc.i0, rc.j0, rc.w, rc.h, tool.door, true);
      if (res.ok) {
        A.sfx("room"); R.invalidate(); const [ci, cj] = [rc.i0 + rc.w / 2, rc.j0 + rc.h / 2]; R.text(ci, cj, `-$${U.fmt(res.room.cost)}`, "#ff9a8a");
        sel = null; cat = null; page = 0;
        const first = Sim.needs(res.room)[0];
        setTool(first ? { kind: "obj", type: first.type, turn: false, room: res.room.id } : null);
        toast("Now put in the furniture");
      }
      else { A.sfx("deny"); toast(res.why); }
      return;
    }
    if (!tool) {
      const mouse = R.pickMouse(m.x, m.y); if (mouse) { Sim.catchMouse(mouse); A.sfx("coin"); return; }
      const pk = R.pick(m.x, m.y);
      if (pk) { sel = { p: pk.p }; A.sfx("select"); return; }
      const o = Sim.objAt(hoverTile.i, hoverTile.j);
      if (o && !o.room) { sel = { o }; A.sfx("select"); return; }
      const r = Sim.roomAt(hoverTile.i, hoverTile.j);
      if (r) { sel = { r }; A.sfx("select"); return; }
      sel = null;
    }
    void S;
  }
  function playInput(dt) {
    const m = I.mouse, S = Sim.S;
    if (I.pressed.has("F5")) { saveGame(); }
    if (modal) {
      if (I.hit("back") && !["intro", "won", "lost", "fax", "newgame", "sandbox"].includes(modal.kind)) modal = null;
      if (m.clicked) for (const b of buttons) if (inRect(m, b.x, b.y, b.w, b.h)) { A.sfx("menuOk"); b.act(); break; }
      return;
    }
    // keyboard
    if (I.pressed.has("Escape")) { if (tool) { if (tool.kind === "room" && tool.phase === "door") tool.phase = "rect"; else setTool(null); } else if (sel) sel = null; else if (cat) cat = null; else modal = { kind: "menu", t: 0 }; }
    if (I.pressed.has("Space")) paused = !paused;
    if (I.pressed.has("Digit1")) { speed = 1; paused = false; } if (I.pressed.has("Digit2")) { speed = 2; paused = false; } if (I.pressed.has("Digit3")) { speed = 3; paused = false; }
    if (I.pressed.has("KeyR") && tool && tool.kind === "obj") { tool.turn = !tool.turn; A.sfx("tool"); }
    const cam = R.cam, ps = 520 * dt / cam.z;
    if (I.keys.has("KeyW") || I.keys.has("ArrowUp")) cam.y -= ps; if (I.keys.has("KeyS") || I.keys.has("ArrowDown")) cam.y += ps;
    if (I.keys.has("KeyA") || I.keys.has("ArrowLeft")) cam.x -= ps; if (I.keys.has("KeyD") || I.keys.has("ArrowRight")) cam.x += ps;
    if (I.pressed.has("KeyQ")) zoom(-1, W / 2, H / 2); if (I.pressed.has("KeyE")) zoom(1, W / 2, H / 2);
    if (m.wheel && m.y > H - BAR - 102 && m.y < H - BAR && pages() > 1) turnPage(Math.sign(m.wheel));
    if (m.wheel && !overUI(m)) zoom(-Math.sign(m.wheel), m.x, m.y);
    // right mouse: drag the view or cancel
    if (m.buttons & 4 || m.buttons & 2) {
      if (!pan) pan = { x: m.x, y: m.y, cx: cam.x, cy: cam.y, moved: false };
      else { if (Math.abs(m.x - pan.x) + Math.abs(m.y - pan.y) > 6) pan.moved = true; cam.x = pan.cx - (m.x - pan.x) / cam.z; cam.y = pan.cy - (m.y - pan.y) / cam.z; }
    } else if (pan) {
      if (!pan.moved) { if (tool) { if (tool.kind === "room" && tool.phase === "door") tool.phase = "rect"; else setTool(null); } else sel = null; }
      pan = null;
    }
    R.clampCam();
    const [ti, tj] = R.toTile(m.x, m.y);
    hoverTile = Sim.inMap(Math.floor(ti), Math.floor(tj)) ? { i: Math.floor(ti), j: Math.floor(tj), fi: ti, fj: tj } : null;
    if (tool && tool.kind === "room" && tool.phase === "door" && hoverTile) tool.door = doorEdge(tool.rc, ti, tj);
    // clicks on the interface
    if (m.clicked) {
      for (const b of buttons) if (inRect(m, b.x, b.y, b.w, b.h)) { A.sfx("menuOk"); b.act(); return; }
      for (const b of SPEEDBTN) if (inRect(m, b.x, b.y, b.w, b.h)) { if (b.s === 0) paused = !paused; else { speed = b.s; paused = false; } A.sfx("tool"); return; }
      for (const b of TOPBTN) if (inRect(m, b.x, b.y, b.w, b.h)) { A.sfx("menuOk"); modal = { kind: b.k, t: 0, tab: "overview" }; return; }
      for (let n = 0; n < CATS.length; n++) {
        const r = catRect(n);
        if (inRect(m, r.x, r.y, r.w, r.h)) {
          const k = CATS[n].k; A.sfx("tool");
          if (k === "hire") { modal = { kind: "hire", t: 0 }; return; }
          if (k === "sell") { cat = null; setTool(tool && tool.kind === "sell" ? null : { kind: "sell" }); return; }
          cat = cat === k ? null : k; page = 0; setTool(null); return;
        }
      }
      const its = items();
      for (let n = 0; n < its.length; n++) {
        const r = itemRect(n);
        if (inRect(m, r.x, r.y, r.w, r.h)) {
          const it = its[n], br = building();
          if (it.kind === "room" && br) { A.sfx("deny"); toast(`Finish the ${ROOMS[br.type].name} first`); return; }
          if (it.locked) { A.sfx("deny"); toast(`The ${ROOMS[it.k].name} has to be researched first`); return; }
          setTool(it.kind === "room" ? { kind: "room", type: it.k, phase: "rect" } : { kind: "obj", type: it.k, turn: false, room: br ? br.id : 0 }); return;
        }
      }
      if (overUI(m)) return;
      if (tool && tool.kind === "room" && tool.phase === "rect" && hoverTile) { drag = { a: { i: hoverTile.i, j: hoverTile.j }, b: { i: hoverTile.i, j: hoverTile.j } }; return; }
      clickWorld(m);
    }
    if (drag) {
      if (hoverTile) drag.b = { i: hoverTile.i, j: hoverTile.j };
      if (!(m.buttons & 1)) {
        const rc = rectFrom(drag.a, drag.b); drag = null;
        const chk = Sim.checkRoom(tool.type, rc.i0, rc.j0, rc.w, rc.h);
        if (chk.ok) { tool.phase = "door"; tool.rc = rc; tool.door = null; A.sfx("tool"); }
        else { A.sfx("deny"); toast(chk.why); }
      }
    }
    void S;
  }
  function zoom(d, mx, my) {
    const cam = R.cam, [ti, tj] = R.toTile(mx, my);
    cam.z = U.clamp(cam.z * (d > 0 ? 1.18 : 1 / 1.18), 0.45, 2);
    const [sx, sy] = R.toScreen(ti, tj); cam.x += (sx - mx) / cam.z; cam.y += (sy - my) / cam.z;
  }
  function centre() { const S = Sim.S; R.cam.z = 1; R.centerOn(S.cam.i, S.cam.j); }

  /* ---------- the play state ---------- */
  States.play = {
    t: 0, paused: false,
    enter(arg) {
      if (!arg || !arg.resume) { centre(); }
      A.playList(["ward", "ward2", "ward3", "ward4"]); XA.Main.setCursor(true);
    },
    pause() { if (!modal) modal = { kind: "menu", t: 0 }; },
    input(dt) { playInput(dt); },
    update(dt) {
      this.t += dt;
      if (toastMsg) { toastMsg.t += dt; if (toastMsg.t > 2.6) toastMsg = null; }
      if (!modal && Sim.S.fax && Sim.S.fax.length) modal = { kind: "fax", t: 0 };
      if (quakeT > 0) quakeT -= dt;
      if (modal || paused) return;
      for (let n = 0; n < speed; n++) Sim.update(dt);
    },
    draw(c) {
      const shake = quakeT > 0 ? Math.min(1, quakeT) * 7 : 0;
      if (shake) { c.save(); c.translate(U.rand(-shake, shake), U.rand(-shake, shake)); }
      R.draw(c, this.t, { sel: sel && sel.p, under, over: (cc) => over(cc, this.t), fade: (o) => tool && tool.kind === "room" && tool.phase === "door" && false });
      if (shake) c.restore();
      drawSteps(c); drawGoals(c);
      buttons = [];
      drawTop(c, this.t); drawBar(c, this.t); drawPanel(c);
      if (paused && !modal) { txt(c, "PAUSED", W / 2, TOP + 40, 34, "#ffffff"); }
      if (toastMsg) { const a = Math.min(1, (2.6 - toastMsg.t) * 2), ty = building() ? H - BAR - 230 : H - BAR - 150; c.globalAlpha = a; panel(c, W / 2 - 220, ty, 440, 44); bodyText(c, toastMsg.s, W / 2, ty + 22, 18, "#ffffff", "center", 420); c.globalAlpha = 1; }
      drawModal(c, this.t);
      if (G.cheat) { c.fillStyle = "#ffd040"; c.beginPath(); c.arc(W - 8, 8, 4, 0, U.TAU); c.fill(); }
    },
  };
  // a new game opens with the level's introduction
  States.intro = {
    enter() { Sim.newGame(0); R.invalidate(); modal = { kind: "newgame", t: 0, level: unlocked(), diff: "normal" }; tool = null; cat = null; sel = null; speed = 1; paused = false; tick = []; UI.go("play"); },
  };

  /* ---------- title menu ---------- */
  States.title.menu.items = [
    { label: "CONTINUE", hidden: () => !hasSave(), action: () => { if (loadGame()) { modal = null; tool = null; cat = null; sel = null; tick = []; paused = false; UI.go("play"); } } },
    { label: "NEW GAME", action: () => UI.go("intro") },
    { label: "HOW TO PLAY", action: () => UI.go("controls") },
    { label: "OPTIONS", action: () => UI.go("options") },
    { label: "HIGHSCORES", action: () => UI.go("highscores") },
  ];
  States.title.menu.y = 330; States.title.menu.h = 50; States.title.menu.gap = 8;
  const titleDraw = States.title.draw;
  States.title.draw = function (ctx) { titleDraw.call(this, ctx); };

  // the painted start screen
  XA.Gfx = {
    drawStart(c, t) {
      if (!R.title) return false;
      backdrop(c, t, "boot");
      const g = c.createLinearGradient(0, H - 170, 0, H); g.addColorStop(0, "rgba(14,26,40,0)"); g.addColorStop(1, "rgba(14,26,40,0.7)");
      c.fillStyle = g; c.fillRect(0, H - 170, W, 170);
      logo(c, t, 96);
      return true;
    },
  };

  XA.Game = { saveGame, loadGame, get tool() { return tool; }, setTool, get speed() { return speed; }, set speed(v) { speed = v; }, select: (s) => { sel = s; }, get modal() { return modal; }, set modal(v) { modal = v; }, set cat(v) { cat = v; } };
})(window.XA);
