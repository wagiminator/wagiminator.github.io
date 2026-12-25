/* DINO HAVEN: interface, controls, theme, campaign, sandbox, saving and the play states */
"use strict";

(function (XA) {
  const { U, States } = XA;
  const A = XA.Audio, I = XA.Input, G = XA.G, UI = XA.UI, Sim = XA.Sim, R = XA.R;
  const { txt, bodyText, panel, inRect, makeMenu, menuInput, menuDraw, wrap } = UI;
  const { ITEMS, SPECIES, STAFF, LEVELS, idx } = Sim;
  const W = U.W, H = U.H;
  const FONT = "'Oswald', 'Arial Narrow', sans-serif", BODY = "Nunito, 'Segoe UI', Arial, sans-serif", OUT = "#10140c";
  const say = (s, o) => A.say(s, o);
  const GOLD = "#f2c14e", SOFT = "#dfe8d4";

  /* ---------- theme for the shared screens ---------- */
  XA.Theme = {
    font: FONT, body: BODY, outline: OUT, round: 10,
    fonts: ["600 30px Oswald", "700 20px Nunito"],
    accent: GOLD, soft: SOFT, menuText: "#eef3e6", menuSel: "#ffffff", menuSize: 30, keyCol: GOLD,
    panel: "rgba(18,30,20,0.86)", panelStroke: "rgba(200,190,140,0.7)",
    sel: (t) => `rgba(196,120,40,${0.8 + 0.08 * Math.sin(t * 5)})`,
    songs: { title: "title" }, stageWord: "ISLAND", hsTitle: "BEST PARKS",
    voiceTest: "Welcome to Dino Haven!", sayHighscore: "New high score! Your park is legendary!",
    hsDefault: [["HAMMOND", 420000, "8"], ["GRANT", 330000, "7"], ["SATTLER", 260000, "6"], ["MALCOLM", 200000, "5"], ["MULDOON", 150000, "4"], ["ARNOLD", 110000, "3"], ["NEDRY", 80000, "3"], ["GENNARO", 55000, "2"], ["LEX", 35000, "1"], ["TIM", 20000, "1"]],
    stageLabel: () => (Sim.S && Sim.S.campaign ? String(Sim.S.level + 1) : "-"),
    controls: [
      ["MOUSE", [["left click", "build / select"], ["drag", "paths, fences, rows"], ["right drag", "move the view"], ["right click", "cancel the tool"], ["wheel", "zoom"]]],
      ["KEYBOARD", [["W A S D / arrows", "move the view"], ["Q / E", "zoom"], ["Space · 1 2 3", "pause · speed"], ["R", "turn a building"], ["T / X", "tranquilizer / demolish"], ["V", "overlay"], ["F5", "save the game"]]],
      ["PARK", [["fences", "close a ring"], ["enclosure", "water + feeder"], ["hatchery", "+ 50% DNA"], ["rangers", "refill feeders"], ["guests", "paths + shops"]]],
    ],
    howto: "Guests arrive by ferry. Lay paths from the gate, close a ring of fences, add water and a feeder and hatch dinosaurs in the hatchery – a species needs 50% DNA, the research lab sends fossil expeditions. Rangers refill feeders and repair fences, cleaners pick up litter, vets cure sick animals and security hunts escapees. Reach every goal of an island to unlock the next one.",
    start() { UI.go("islands"); },
    back(ctx, t, kind) { backdrop(ctx, t, kind); },
    logo(ctx, t, y) { logo(ctx, t, y); },
    onCheat(on) { if (on && Sim.S && !Sim.S.demo) Sim.S.money += 100000; },
  };
  XA.SECRET = [84, 82, 69, 88];   // TREX

  function backdrop(ctx, t, kind) {
    const S = Sim.S;
    if (!S || (!S.demo && !inGame)) { Sim.demo(); R.cam.z = 1.15; R.centerOn(Sim.S.cam.i, Sim.S.cam.j); }
    if (Sim.S.demo) {
      Sim.update(1 / 60);
      const c = Sim.S.cam; const [x, y] = R.iso(c.i + Math.sin(t * 0.05) * 4, c.j + Math.cos(t * 0.04) * 3);
      R.cam.x = x; R.cam.y = y;
    }
    R.draw(ctx, t);
    ctx.fillStyle = kind === "menu" ? "rgba(8,16,10,0.62)" : "rgba(8,16,10,0.35)"; ctx.fillRect(0, 0, W, H);
  }
  function logo(ctx, t, y) {
    ctx.save(); ctx.translate(W / 2, y);
    const g = ctx.createLinearGradient(0, -50, 0, 40); g.addColorStop(0, "#ffe3a0"); g.addColorStop(1, "#d48a2a");
    txt(ctx, "DINO HAVEN", 0, 0, 104, g);
    ctx.restore();
    bodyText(ctx, "BUILD  ·  BREED  ·  BEWARE", W / 2, y + 74, 24, "#e8efd8");
  }

  /* ---------- saving: one slot for the campaign, one for the sandbox ---------- */
  const SAVE = { campaign: XA.PREFIX + ".save.campaign", sandbox: XA.PREFIX + ".save.sandbox" };
  function readSave(slot) { try { const s = localStorage.getItem(SAVE[slot]); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function saveInfo(slot) { const d = readSave(slot); return d ? { level: d.level, day: d.day, saved: d.saved, N: d.N } : null; }
  function saveGame(quiet) {
    const S = Sim.S;
    if (!S || S.demo || S.over) return false;
    try {
      localStorage.setItem(SAVE[S.sandbox ? "sandbox" : "campaign"], Sim.serialize());
      if (!quiet) { flash("Game saved"); A.sfx("menuOk"); }
      return true;
    } catch (e) { if (!quiet) { flash("Could not save – the browser storage is full or blocked"); A.sfx("deny"); } return false; }
  }
  function loadGame(slot) {
    try {
      const d = localStorage.getItem(SAVE[slot]);
      if (!d) return false;
      Sim.load(d);
      G.run = { score: 0, cheated: G.cheat || slot === "sandbox" };
      startSession(slot === "sandbox" ? "Welcome back to your sandbox!" : `Welcome back to ${LEVELS[Sim.S.level].name}!`);
      return true;
    } catch (e) { console.warn(e); return false; }
  }
  const progress = () => XA.Store.get("campaign", { done: 0 });     // number of islands completed

  /* ---------- game session ---------- */
  let inGame = false, tool = "select", cat = "build", flip = false, sel = null, drag = null, panelMode = null, speed = 1, lastStars = 0, rdown = null, hover = null,
    lastMouse = { x: 0, y: 0 }, toast = null, lastMsg = null, view = 0, hoverInfo = null;
  function newGame(opts) {
    G.run = { score: 0, cheated: G.cheat || !!(opts && opts.sandbox) };
    Sim.newPark(undefined, opts || {});
    if (G.cheat) Sim.S.money += 100000;
    const L = Sim.S.campaign ? LEVELS[Sim.S.level] : null;
    startSession(L ? `Island ${Sim.S.level + 1}: ${L.name}. ${L.text}` : "Welcome to your sandbox island!");
  }
  function startSession(greeting) {
    const S = Sim.S;
    R.fx.length = 0; R.flash = 0;
    R.cam.z = 1; R.centerOn(S.cam.i, S.cam.j);
    tool = "select"; cat = "build"; sel = null; panelMode = null; speed = 1; lastStars = S.stars; toast = null; inGame = true; view = 0;
    Sim.onNews = (text, kind) => { A.sfx(kind === "alarm" ? "siren" : "news"); if (kind === "alarm" && /escaped/.test(text)) say("Warning! A dinosaur has escaped!", { force: true }); };
    Sim.onEvent = (e, o) => {
      if (e === "roar") A.sfx(["raptor", "dilo", "galli", "pachy"].includes(o.sp) ? "roarSmall" : "roar");
      if (e === "break") A.sfx("crash");
      if (e === "scream") A.sfx("scream");
      if (e === "horn") A.sfx("horn");
      if (e === "storm") { A.sfx("thunder"); say("A storm is coming!"); }
      if (e === "dart") A.sfx("dart");
      if (e === "coin") { R.text(o.x, o.y, "+$" + o.v, "rgba(150,255,120,A)", o.z + 26); A.sfx("coin"); }
    };
    Sim.onMonth = (f) => {
      const inc = f.entry + f.shops + (f.rides || 0), exp = f.build + f.upkeep + f.food + f.other + (f.staff || 0);
      toast = { t: 0, f };
      A.sfx("month");
      Sim.S.news.unshift({ text: `Month ${f.month + 1} closed: income $${U.fmt(inc)}, costs $${U.fmt(exp)}`, kind: "info", t: 0 });
      if (!Sim.S.over) saveGame(true);          // autosave every month
    };
    UI.go("play");
    A.playSong("park");
    setTimeout(() => say(greeting), 400);
  }

  /* ---------- toolbar: categories and their items ---------- */
  const CATS = [
    { k: "select", name: "Select", icon: "select" },
    { k: "build", name: "Enclosures", icon: "fence_w", items: ["path", "fence_w", "fence_s", "feed_h", "feed_c", "dig", "fill"] },
    { k: "herbs", name: "Herbivores", icon: "trike", items: Object.keys(SPECIES).filter((k) => SPECIES[k].diet === "h") },
    { k: "carns", name: "Carnivores", icon: "rex", items: Object.keys(SPECIES).filter((k) => SPECIES[k].diet === "c") },
    { k: "guests", name: "Guests", icon: "food", items: ["food", "drinks", "icecream", "restaurant", "toilet", "bench", "platform", "playground", "souvenir", "museum", "petting", "adventure", "fountain", "statue"] },
    { k: "park", name: "Services", icon: "hatchery", items: ["hatchery", "lab", "ranger_st", "vet"] },
    { k: "nature", name: "Nature", icon: "palm", items: ["palm", "jungle", "araucaria", "fern", "bush", "rock"] },
    { k: "tools", name: "Tools", icon: "demolish", items: ["demolish", "dart"] },
  ];
  const BAR = 74, CB = 52, IB = 44;
  const CAT_BTN = CATS.map((c, n) => ({ c, x: 10 + n * (CB + 4), y: H - BAR + 6, w: CB, h: BAR - 12 }));
  const ITEM_X = 10 + CATS.length * (CB + 4) + 14;
  function itemButtons() {
    const c = CATS.find((c) => c.k === cat);
    if (!c || !c.items) return [];
    return c.items.map((k, n) => ({ k, x: ITEM_X + n * (IB + 4), y: H - BAR + 15, w: IB, h: IB }));
  }
  ITEMS.select = { name: "Select", cost: 0, kind: "select", lv: 1, info: "Click animals, guests, buildings, fences and enclosures to see how they are doing." };
  const LINE = new Set(["path", "fence", "terra", "demolish", "deco"]);
  const locked = (k) => !Sim.avail(k);
  function drawIcon(c, k, x, y, s) {
    const it = ITEMS[k], cx = x + s / 2, cy = y + s / 2;
    const dia = (col, edge) => { c.beginPath(); c.moveTo(cx, cy - 9); c.lineTo(cx + 17, cy); c.lineTo(cx, cy + 9); c.lineTo(cx - 17, cy); c.closePath(); c.fillStyle = col; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 1.5; c.stroke(); } };
    switch (k) {
      case "select": c.fillStyle = "#fff"; c.strokeStyle = "#000"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - 6, cy - 11); c.lineTo(cx + 8, cy + 2); c.lineTo(cx + 1, cy + 3); c.lineTo(cx + 5, cy + 11); c.lineTo(cx + 2, cy + 12); c.lineTo(cx - 2, cy + 4); c.lineTo(cx - 6, cy + 8); c.closePath(); c.fill(); c.stroke(); break;
      case "path": dia("#b8946a", "#6d5234"); break;
      case "dig": dia("#2f7f96", "#bfe8f0"); c.strokeStyle = "#dff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - 8, cy); c.quadraticCurveTo(cx - 4, cy - 3, cx, cy); c.quadraticCurveTo(cx + 4, cy + 3, cx + 8, cy); c.stroke(); break;
      case "fill": dia("#d8c48c", "#8a7448"); c.fillStyle = "#4a3a20"; c.beginPath(); c.moveTo(cx, cy - 8); c.lineTo(cx + 5, cy - 1); c.lineTo(cx - 5, cy - 1); c.fill(); break;
      case "fence_w": case "fence_s": {
        const st = k === "fence_s";
        for (let p = 0; p < 3; p++) { c.fillStyle = st ? "#9aa0a5" : "#7d5634"; c.fillRect(cx - 13 + p * 12, cy - 11, 3, 22); }
        c.strokeStyle = st ? "#d0d4d8" : "#a87a4c"; c.lineWidth = st ? 1 : 2.5;
        for (const h of st ? [-8, -3, 2, 7] : [-6, 4]) { c.beginPath(); c.moveTo(cx - 14, cy + h); c.lineTo(cx + 14, cy + h); c.stroke(); }
        if (st) { c.strokeStyle = "#e0b020"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 14, cy - 11); c.lineTo(cx + 14, cy - 11); c.stroke(); }
        break;
      }
      case "demolish": c.strokeStyle = "#ff6a50"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(cx - 9, cy - 9); c.lineTo(cx + 9, cy + 9); c.moveTo(cx + 9, cy - 9); c.lineTo(cx - 9, cy + 9); c.stroke(); break;
      case "dart": c.strokeStyle = "#7fd0ff"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 11, 0, U.TAU); c.moveTo(cx - 15, cy); c.lineTo(cx - 5, cy); c.moveTo(cx + 5, cy); c.lineTo(cx + 15, cy); c.moveTo(cx, cy - 15); c.lineTo(cx, cy - 5); c.moveTo(cx, cy + 5); c.lineTo(cx, cy + 15); c.stroke(); break;
      default: R.icon(c, it.kind === "dino" ? it.sp + "_w0" : it.spr || k, cx, cy, s - 6);
    }
  }
  function drawToolbar(c, t) {
    const S = Sim.S;
    const g = c.createLinearGradient(0, H - BAR, 0, H); g.addColorStop(0, "rgba(16,26,16,0.86)"); g.addColorStop(1, "rgba(8,14,8,0.96)");
    c.fillStyle = g; c.fillRect(0, H - BAR, W, BAR);
    c.fillStyle = "rgba(200,190,140,0.5)"; c.fillRect(0, H - BAR, W, 1); c.fillRect(ITEM_X - 8, H - BAR + 8, 1, BAR - 16);
    const alarm = S.dinos.some((d) => d.escaped && d.state !== "crate");
    for (const b of CAT_BTN) {
      const on = b.c.k === cat, hov = inRect(I.mouse, b.x, b.y, b.w, b.h);
      c.fillStyle = on ? "rgba(196,120,40,0.9)" : hov ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.07)";
      c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 6); c.fill();
      drawIcon(c, b.c.icon, b.x + 4, b.y - 2, b.w - 8);
      bodyText(c, b.c.name.toUpperCase(), b.x + b.w / 2, b.y + b.h - 8, b.c.name.length > 9 ? 8 : 9, on ? "#fff" : "#b9c4a8");
      if (b.c.k === "tools" && alarm) { c.strokeStyle = `rgba(255,70,50,${0.6 + 0.4 * Math.sin(t * 8)})`; c.lineWidth = 2.5; c.beginPath(); c.roundRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 7); c.stroke(); }
    }
    for (const b of itemButtons()) {
      const on = b.k === tool, hov = inRect(I.mouse, b.x, b.y, b.w, b.h), lk = locked(b.k), it = ITEMS[b.k];
      c.fillStyle = on ? "rgba(196,120,40,0.9)" : hov ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.07)";
      c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 6); c.fill();
      if (on) { c.strokeStyle = "#ffe0a0"; c.lineWidth = 1.5; c.stroke(); }
      c.globalAlpha = lk ? 0.3 : 1; drawIcon(c, b.k, b.x, b.y, b.w); c.globalAlpha = 1;
      if (lk) { c.fillStyle = GOLD; c.font = "800 9px Nunito"; c.textAlign = "center"; c.fillText("ISLAND " + it.lv, b.x + b.w / 2, b.y + b.h - 4); }
      else if (it.kind === "dino" && S.dna[it.sp] < 50) { c.fillStyle = "#7fd0ff"; c.font = "800 10px Nunito"; c.textAlign = "center"; c.fillText(Math.floor(S.dna[it.sp]) + "% DNA", b.x + b.w / 2, b.y + b.h - 4); }
      if (b.k === "dart" && alarm) { c.strokeStyle = `rgba(255,70,50,${0.6 + 0.4 * Math.sin(t * 8)})`; c.lineWidth = 2.5; c.beginPath(); c.roundRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 7); c.stroke(); }
    }
  }
  function tooltip(c) {
    let k = null, b = itemButtons().find((b) => inRect(I.mouse, b.x, b.y, b.w, b.h));
    if (b) k = b.k;
    else { const cb = CAT_BTN.find((b) => inRect(I.mouse, b.x, b.y, b.w, b.h)); if (cb && cb.c.k === "select") { k = "select"; b = cb; } }
    if (!k) return;
    const it = ITEMS[k], S = Sim.S;
    let info = it.info;
    if (locked(k)) info = `Becomes available on island ${it.lv}.`;
    else if (it.kind === "dino") { const sp = SPECIES[it.sp]; info = `${sp.info} ${sp.diet === "c" ? "Carnivore" : "Herbivore"}, herd ${sp.group[0]}${sp.group[1] > sp.group[0] ? "–" + sp.group[1] : ""}, DNA ${Math.floor(S.dna[it.sp])}%.`; }
    const w = 300, x = U.clamp(b.x + b.w / 2 - w / 2, 6, W - w - 6), y = H - BAR - 100;
    c.fillStyle = "rgba(14,22,14,0.95)"; c.beginPath(); c.roundRect(x, y, w, 92, 8); c.fill(); c.strokeStyle = "rgba(200,190,140,0.6)"; c.lineWidth = 1; c.stroke();
    txt(c, it.name.toUpperCase(), x + 12, y + 18, 18, GOLD, "left");
    if (it.cost) bodyText(c, "$" + U.fmt(it.cost) + (LINE.has(it.kind) ? " / tile" : ""), x + w - 12, y + 18, 14, "#fff", "right");
    wrap(c, info, x + 12, y + 42, w - 24, 17, 13, SOFT);
  }

  /* ---------- top bar ---------- */
  const SPEEDS = [0, 1, 2, 4];
  const SPEEDBTN = SPEEDS.map((s, i) => ({ s, x: W - 170 + i * 40, y: 7, w: 36, h: 30 }));
  const FEEBTN = [{ d: -5, x: 560, y: 9, w: 26, h: 26 }, { d: 5, x: 672, y: 9, w: 26, h: 26 }];
  const TOPBTN = [{ k: "park", label: "PARK", x: 712 }, { k: "staff", label: "STAFF", x: 784 }, { k: "lab", label: "DNA LAB", x: 856 }, { k: "view", label: "VIEW", x: 948 }].map((b) => Object.assign(b, { y: 7, w: b.k === "lab" ? 86 : 66, h: 30 }));
  const VIEWS = ["", "FENCES", "COMFORT", "GUESTS"];
  function star(c, x, y, r, fill) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i & 1 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath();
    c.fillStyle = "rgba(255,255,255,0.15)"; c.fill();
    if (fill > 0) { c.save(); c.clip(); c.fillStyle = GOLD; c.fillRect(x - r, y - r, 2 * r * fill, 2 * r); c.restore(); }
    c.strokeStyle = "rgba(0,0,0,0.5)"; c.lineWidth = 1; c.stroke();
  }
  function topButton(c, b, on, label) {
    c.fillStyle = on ? "rgba(196,120,40,0.9)" : inRect(I.mouse, b.x, b.y, b.w, b.h) ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.12)";
    c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 5); c.fill(); txt(c, label, b.x + b.w / 2, b.y + 16, 14, "#fff");
  }
  function drawTop(c) {
    const S = Sim.S;
    const g = c.createLinearGradient(0, 0, 0, 44); g.addColorStop(0, "rgba(10,18,10,0.95)"); g.addColorStop(1, "rgba(16,26,16,0.82)");
    c.fillStyle = g; c.fillRect(0, 0, W, 44); c.fillStyle = "rgba(200,190,140,0.5)"; c.fillRect(0, 44, W, 1);
    txt(c, S.money === Infinity ? "$ ∞" : "$" + U.fmt(S.money), 14, 23, 24, S.money < 0 ? "#ff7060" : "#f6e7b0", "left");
    bodyText(c, `Guests ${S.guests.length}`, 160, 23, 15, "#fff", "left");
    for (let i = 0; i < 5; i++) star(c, 254 + i * 21, 22, 9, U.clamp(S.stars - i, 0, 1));
    const date = S.sandbox ? `Sandbox · Day ${S.day + 1}` : S.campaign ? `Island ${S.level + 1} · Month ${S.month + 1}/${S.monthsLimit}` : `Month ${S.month + 1}`;
    bodyText(c, date, 370, 23, 14, SOFT, "left");
    bodyText(c, `Entry $${S.fee}`, 629, 23, 15, "#fff");
    for (const b of FEEBTN) { c.fillStyle = inRect(I.mouse, b.x, b.y, b.w, b.h) ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.12)"; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 5); c.fill(); bodyText(c, b.d < 0 ? "–" : "+", b.x + b.w / 2, b.y + 14, 18, "#fff"); }
    for (const b of TOPBTN) topButton(c, b, b.k === "view" ? view > 0 : panelMode === b.k, b.k === "view" && view ? VIEWS[view] : b.label);
    for (const b of SPEEDBTN) {
      const on = speed === b.s;
      c.fillStyle = on ? "rgba(196,120,40,0.9)" : inRect(I.mouse, b.x, b.y, b.w, b.h) ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.12)";
      c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 5); c.fill();
      c.fillStyle = "#fff";
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      if (b.s === 0) { c.fillRect(cx - 6, cy - 7, 4, 14); c.fillRect(cx + 2, cy - 7, 4, 14); }
      else { const n = b.s === 4 ? 3 : b.s; for (let k = 0; k < n; k++) { const x = cx - n * 4 + k * 8; c.beginPath(); c.moveTo(x, cy - 7); c.lineTo(x + 8, cy); c.lineTo(x, cy + 7); c.fill(); } }
    }
  }
  function topClick(m) {
    for (const b of SPEEDBTN) if (inRect(m, b.x, b.y, b.w, b.h)) { speed = b.s; A.sfx("tool"); return; }
    for (const b of FEEBTN) if (inRect(m, b.x, b.y, b.w, b.h)) { Sim.setFee(Sim.S.fee + b.d); A.sfx("tool"); return; }
    for (const b of TOPBTN) if (inRect(m, b.x, b.y, b.w, b.h)) {
      if (b.k === "view") { view = (view + 1) % VIEWS.length; A.sfx("tool"); return; }
      panelMode = panelMode === b.k ? null : b.k; sel = null; A.sfx("select"); return;
    }
    if (inRect(m, 240, 8, 110, 28)) { panelMode = panelMode === "park" ? null : "park"; sel = null; A.sfx("select"); }
  }

  /* ---------- first steps, island goals, news ---------- */
  const STEPS = [
    ["Lay paths from the entrance", (S) => S.path.reduce((a, b, k) => a + (b && !S.fixed[k] ? 1 : 0), 0) >= 16],
    ["Close a ring of fences", (S) => S.regions.some((r) => r.encl && r.fenceAdj.length)],
    ["Give the enclosure water and a feeder", (S) => S.regions.some((r) => r.encl && r.fenceAdj.length && r.water && (r.feed.h.length || r.feed.c.length))],
    ["Build a hatchery", (S) => S.buildings.some((b) => b.type === "hatchery")],
    ["Hatch a dinosaur inside", (S) => S.dinos.length > 0],
    ["Food, drinks and restrooms at a path", (S) => ["food", "drinks", "toilet"].every((t) => S.buildings.some((b) => b.type === t))],
    ["Ranger station + rangers for the feeders", (S) => S.staff.some((p) => p.role === "ranger")],
  ];
  function drawSteps(c) {
    const S = Sim.S;
    if (S.stepsDone || (S.campaign && S.level > 0)) return false;
    const done = STEPS.map(([, f]) => f(S));
    if (done.every(Boolean)) { S.stepsDone = true; say("Great start! Now keep your guests and dinosaurs happy."); return false; }
    const x = 10, h = 34 + STEPS.length * 20, y = H - BAR - h - 10;
    c.fillStyle = "rgba(14,22,14,0.84)"; c.beginPath(); c.roundRect(x, y, 312, h, 8); c.fill();
    txt(c, "FIRST STEPS", x + 12, y + 17, 16, GOLD, "left");
    STEPS.forEach(([s], n) => { bodyText(c, done[n] ? "✔" : "•", x + 14, y + 40 + n * 20, 14, done[n] ? "#90e070" : GOLD, "left"); bodyText(c, s, x + 32, y + 40 + n * 20, 13, done[n] ? "#8a9a80" : "#fff", "left"); });
    return true;
  }
  function drawGoals(c) {
    const S = Sim.S;
    if (!S.campaign) return;
    const gs = S.goalState || Sim.goals(), L = LEVELS[S.level];
    const x = 10, h = 52 + gs.length * 20, y = H - BAR - h - 10;
    c.fillStyle = "rgba(14,22,14,0.84)"; c.beginPath(); c.roundRect(x, y, 312, h, 8); c.fill();
    txt(c, `ISLAND ${S.level + 1}: ${L.name.toUpperCase()}`, x + 12, y + 17, 15, GOLD, "left");
    bodyText(c, `${Math.max(0, S.monthsLimit - S.month)} months left`, x + 300, y + 17, 12, SOFT, "right");
    gs.forEach((g, n) => {
      const yy = y + 42 + n * 20;
      bodyText(c, g.done ? "✔" : "•", x + 14, yy, 14, g.done ? "#90e070" : GOLD, "left");
      bodyText(c, g.text, x + 32, yy, 13, g.done ? "#8a9a80" : "#fff", "left");
      bodyText(c, g.cur, x + 300, yy, 13, g.done ? "#90e070" : SOFT, "right");
    });
  }
  function drawNews(c) {
    const S = Sim.S;
    let y = 58;
    for (const n of S.news.slice(0, 4)) {
      if (n.t > 14) continue;
      const a = Math.min(1, (14 - n.t) / 2);
      c.globalAlpha = a;
      c.font = `700 15px ${BODY}`; const w = c.measureText(n.text).width + 26;
      c.fillStyle = n.kind === "alarm" ? "rgba(120,24,16,0.88)" : n.kind === "warn" ? "rgba(110,70,10,0.88)" : "rgba(14,24,14,0.82)";
      c.beginPath(); c.roundRect(10, y, w, 26, 6); c.fill();
      bodyText(c, n.text, 22, y + 13, 15, "#fff", "left");
      n.rect = [10, y, w, 26];
      c.globalAlpha = 1; y += 31;
    }
  }

  /* ---------- side panel ---------- */
  const PY = 54;
  let PX = W - 316, PW = 306;                          // the DNA lab needs a wider panel
  let panelButtons = [], panelH = 0;
  function bar(c, x, y, w, v, col, label) {
    bodyText(c, label, x, y, 14, SOFT, "left");
    c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(x + 96, y - 6, w - 96, 12);
    c.fillStyle = col; c.fillRect(x + 96, y - 6, (w - 96) * U.clamp(v / 100, 0, 1), 12);
  }
  function btn(c, x, y, w, label, act, col = "rgba(196,120,40,0.85)", h = 28) {
    const hov = inRect(I.mouse, x, y, w, h);
    c.fillStyle = hov ? "rgba(230,150,60,0.95)" : col; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill();
    txt(c, label, x + w / 2, y + h / 2 + 1, 14, "#fff");
    panelButtons.push({ x, y, w, h, act });
  }
  function lineCount(c, s, w, size) {
    c.font = `600 ${size}px ${BODY}`; let n = 1, line = "";
    for (const word of s.split(" ")) { const l = line ? line + " " + word : word; if (c.measureText(l).width > w && line) { n++; line = word; } else line = l; }
    return n;
  }
  const check = (ok) => (ok ? "✔" : "✘");
  const run = (r, okSfx = "menuOk") => { if (r && r.ok) A.sfx(okSfx); else { A.sfx("deny"); if (r && r.why) flash(r.why); } };
  function frame(c, h, w = 306) {
    panelH = h; PW = w; PX = W - 10 - w;
    c.fillStyle = "rgba(14,22,14,0.92)"; c.beginPath(); c.roundRect(PX, PY, PW, h, 10); c.fill(); c.strokeStyle = "rgba(200,190,140,0.6)"; c.lineWidth = 1; c.stroke();
    const cx = PX + PW - 26, cy = PY + 8;
    bodyText(c, "✕", cx + 9, cy + 10, 16, inRect(I.mouse, cx, cy, 20, 20) ? GOLD : "#aaa");
    panelButtons.push({ x: cx, y: cy, w: 20, h: 20, act: () => { sel = null; panelMode = null; } });
  }
  function drawPanel(c) {
    panelButtons = []; panelH = 0; PW = 306; PX = W - 316;
    const S = Sim.S;
    if (!sel && !panelMode) return;
    const x = PX + 14, w = PW - 28; let y = PY + 22;
    if (panelMode === "park") {
      frame(c, 500);
      txt(c, "YOUR PARK", x, y, 22, GOLD, "left"); y += 32;
      for (let i = 0; i < 5; i++) star(c, x + 10 + i * 24, y, 10, U.clamp(S.stars - i, 0, 1));
      bodyText(c, `${S.stars.toFixed(1)} stars`, x + 130, y, 15, "#fff", "left"); y += 24;
      bodyText(c, `Animal appeal ${Math.round(S.dinoScore)}  ·  Happiness ${Math.round(S.sat)}%`, x, y, 13, SOFT, "left"); y += 19;
      bodyText(c, `Safety ${S.incidents > 0.3 ? "– recent incidents" : "good"}  ·  Guests ${S.guests.length} (${S.guestsTotal} total)`, x, y, 13, S.incidents > 0.3 ? "#ff9080" : SOFT, "left"); y += 19;
      bodyText(c, `Park value $${U.fmt(S.value)}`, x, y, 13, SOFT, "left"); y += 26;
      txt(c, "THIS MONTH", x, y, 16, GOLD, "left"); y += 22;
      const f = S.fin;
      for (const [k, l, s] of [["entry", "Entry fees", 1], ["shops", "Shops & food", 1], ["rides", "Attractions", 1], ["build", "Building", -1], ["upkeep", "Upkeep", -1], ["staff", "Wages", -1], ["food", "Animal food", -1], ["other", "Other", 0]]) {
        bodyText(c, l, x, y, 13, SOFT, "left"); bodyText(c, (s < 0 ? "-" : "") + "$" + U.fmt(f[k] || 0), PX + PW - 14, y, 13, s > 0 ? "#a8e090" : s < 0 ? "#ffb0a0" : "#fff", "right"); y += 18;
      }
      y += 8; txt(c, "GUESTS THINK", x, y, 16, GOLD, "left"); y += 22;
      const th = Object.entries(S.thoughts).sort((a, b) => b[1] - a[1]).slice(0, 4);
      if (!th.length) bodyText(c, "–", x, y, 13, SOFT, "left");
      for (const [s] of th) { bodyText(c, "“" + s + "”", x, y, 13, "#fff", "left"); y += 18; }
      y += 8;
      if (S.storm > 0) { bodyText(c, "Storm – steel fences have no power", x, y, 13, "#ffb070", "left"); y += 18; }
      if (S.vip) bodyText(c, "A travel writer is visiting the park", x, y, 13, GOLD, "left");
      return;
    }
    if (panelMode === "staff") {
      frame(c, 384);
      txt(c, "STAFF", x, y, 22, GOLD, "left"); y += 30;
      for (const role in STAFF) {
        const st = STAFF[role], n = S.staff.filter((p) => p.role === role).length, has = S.buildings.some((b) => b.type === st.at);
        R.icon(c, st.spr + "_f0", x + 12, y + 14, 30);
        txt(c, st.name.toUpperCase(), x + 34, y + 4, 15, has ? "#fff" : "#888", "left");
        bodyText(c, `$${st.wage}/month · ${n} hired`, x + 34, y + 23, 12, SOFT, "left");
        btn(c, x + w - 64, y + 2, 28, "–", () => { Sim.fire(role); A.sfx("menuBack"); }, "rgba(110,60,40,0.85)");
        btn(c, x + w - 30, y + 2, 28, "+", () => run(Sim.hire(role)));
        y += 40;
        bodyText(c, has ? st.info : `Needs a ${ITEMS[st.at].name}.`, x + 34, y - 2, 12, has ? "#aab4a0" : "#ff9a80", "left");
        y += 24;
      }
      let wages = 0; for (const p of S.staff) wages += STAFF[p.role].wage;
      bodyText(c, `Wages: $${U.fmt(wages)} per month`, x, y + 4, 14, "#fff", "left");
      return;
    }
    if (panelMode === "lab") {
      const list = Object.keys(SPECIES).filter((k) => Sim.avail(k));
      // many species: herbivores and carnivores side by side
      const cols = list.length > 14 ? ["h", "c"].map((d) => list.filter((k) => SPECIES[k].diet === d)) : [list], two = cols.length > 1;
      frame(c, 96 + (two ? 20 : 0) + Math.max(...cols.map((l) => l.length)) * 30, two ? 28 + 278 * 2 + 22 : 306);
      const x0 = PX + 14;
      txt(c, "DNA LAB", x0, y, 22, GOLD, "left");
      btn(c, PX + PW - 134, y - 12, 96, "ALMANAC", () => UI.go("almanac", { back: "play", run: true }), "rgba(40,90,120,0.9)", 24); y += 24;
      const labs = S.buildings.some((b) => b.type === "lab");
      if (S.exped) bodyText(c, `Expedition: ${SPECIES[S.exped.sp].name}, ${Math.ceil(S.exped.t / Sim.DAY)} days left`, x0, y, 13, "#7fd0ff", "left");
      else bodyText(c, labs ? "Expeditions find fossils: +16–30% DNA" : "Build a research lab for expeditions", x0, y, 13, labs ? SOFT : "#ff9a80", "left");
      y += 20;
      cols.forEach((col, n) => {
        const x = x0 + n * 300; let yy = y;
        if (two) { txt(c, n ? "CARNIVORES" : "HERBIVORES", x, yy + 4, 14, GOLD, "left"); yy += 20; }
        for (const k of col) {
          const d = S.dna[k];
          R.icon(c, k + "_w0", x + 14, yy + 10, 26);
          bodyText(c, SPECIES[k].name, x + 32, yy + 4, 13, "#fff", "left");
          c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(x + 32, yy + 14, 110, 6);
          c.fillStyle = d >= 50 ? "#70c060" : "#7fd0ff"; c.fillRect(x + 32, yy + 14, (110 * d) / 100, 6);
          c.fillStyle = "#fff"; c.fillRect(x + 32 + 55, yy + 12, 1, 10);
          bodyText(c, `${Math.floor(d)}%`, x + 150, yy + 17, 12, d >= 50 ? "#90e070" : "#7fd0ff", "left");
          if (d < 100 && labs && !S.exped) btn(c, x + w - 92, yy - 2, 92, `$${U.fmt(Sim.expCost(k))}`, () => run(Sim.expedition(k)), "rgba(40,90,120,0.9)", 24);
          yy += 30;
        }
      });
      return;
    }
    if (!sel) return;
    if (sel.dino) {
      const d = sel.dino, sp = SPECIES[d.sp];
      if (d.dead || d.state === "crate") { sel = null; return; }
      frame(c, 392);
      txt(c, sp.name.toUpperCase(), x, y, 22, GOLD, "left"); y += 28;
      const st = d.escaped ? "ESCAPED!" : d.sick ? "Sick – needs a vet" : d.state === "sleep" ? "Sleeping" : d.state === "attack" ? "Attacking the fence!" : d.state === "eat" ? "Eating" : d.state === "hunt" ? "Hunting" : d.hunger < 30 ? "Hungry" : d.stress > 60 ? "Stressed" : "Content";
      bodyText(c, st, x, y, 15, d.escaped || d.state === "attack" || d.sick ? "#ff8070" : "#fff", "left");
      bodyText(c, `DNA ${Math.floor(S.dna[d.sp])}%`, x + w, y, 13, "#7fd0ff", "right"); y += 24;
      bar(c, x, y, w, d.hunger, "#d8b040", "Food"); y += 19;
      bar(c, x, y, w, d.health == null ? 100 : d.health, d.sick ? "#e05a40" : "#60b0e0", "Health"); y += 19;
      bar(c, x, y, w, d.comfort, "#70c060", "Comfort"); y += 19;
      bar(c, x, y, w, d.stress, "#e05a40", "Stress"); y += 26;
      const cf = d.cf || {}, r = S.regions[d.region], n = r && r.count ? r.count[d.sp] || 0 : 0;
      const rows = [
        [cf.food > 0, sp.diet === "c" ? "Meat feeder" : "Plant feeder"],
        [cf.space >= 0.99, `Space ${Math.round((cf.space || 0) * 100)}%`],
        [cf.water >= 0.99, sp.water ? `Lots of water (${r ? Math.min(10, r.water) : 0}/10)` : "Water"],
        [cf.forest > 0.7, `Cover ${Math.round(((r && r.forest) || 0) * 100)}% (likes ${Math.round(sp.forest * 100)}%)`],
        [cf.social > 0.99, `Herd ${n} (likes ${sp.group[0]}${sp.group[1] > sp.group[0] ? "–" + sp.group[1] : ""})`],
        [cf.danger >= 1, sp.diet === "h" ? "No predators" : "Safe"],
      ];
      for (const [ok, l] of rows) { bodyText(c, check(ok), x, y, 14, ok ? "#90e070" : "#ff8070", "left"); bodyText(c, l, x + 22, y, 13, SOFT, "left"); y += 18; }
      y += 10;
      btn(c, x, y, 130, "TRANQUILIZE", () => { if (Sim.dart(d)) { A.sfx("dart"); if (d.state === "sleep") A.sfx("sleep"); } else A.sfx("deny"); });
      btn(c, x + 140, y, w - 140, `SELL $${U.fmt(sp.price * 0.3)}`, () => { Sim.sellDino(d); A.sfx("cash"); sel = null; }, "rgba(110,60,40,0.85)");
      btn(c, x, y + 38, w, "ALMANAC", () => UI.go("almanac", { back: "play", run: true, sp: d.sp }), "rgba(40,90,120,0.9)");
    } else if (sel.guest) {
      const g = sel.guest;
      if (g.st === "gone") { sel = null; return; }
      const names = Object.keys(g.seen).map((k) => SPECIES[k].name), seen = "Seen: " + (names.length ? names.join(", ") : "no dinosaurs yet");
      frame(c, Math.max(260, 188 + 18 * lineCount(c, seen, w, 13)));
      txt(c, "GUEST", x, y, 22, GOLD, "left"); y += 30;
      bodyText(c, g.thought ? "“" + g.thought + "”" : "“What a lovely day.”", x, y, 14, "#fff", "left"); y += 26;
      bar(c, x, y, w, g.joy, "#70c060", "Happiness"); y += 20;
      bar(c, x, y, w, 100 - g.hunger, "#d8b040", "Not hungry"); y += 20;
      bar(c, x, y, w, 100 - g.thirst, "#50a8e0", "Not thirsty"); y += 20;
      bar(c, x, y, w, 100 - g.bladder, "#b080d0", "Comfort"); y += 26;
      bodyText(c, `Cash $${Math.round(g.money)}  ·  ${g.st === "leave" || g.st === "wait" ? "going home" : g.st === "flee" ? "running away!" : "visiting"}`, x, y, 14, SOFT, "left"); y += 20;
      wrap(c, seen, x, y, w, 18, 13, SOFT);
    } else if (sel.b) {
      const b = sel.b, it = ITEMS[b.type] || { name: "Park Entrance" };
      if (!S.buildings.includes(b)) { sel = null; return; }
      frame(c, it.feeder ? 230 : 200);
      txt(c, b.type === "entrance" ? "PARK ENTRANCE" : it.name.toUpperCase(), x, y, 22, GOLD, "left"); y += 30;
      if (it.price) { bodyText(c, `Price $${it.price}  ·  Visitors ${b.served}  ·  Earned $${U.fmt(b.income || 0)}`, x, y, 13, "#fff", "left"); y += 22; }
      if (b.type === "entrance") { bodyText(c, `Entry fee $${S.fee} – change it in the top bar.`, x, y, 13, "#fff", "left"); y += 22; }
      if (it.feeder) {
        bar(c, x, y, w, (b.stock / 12) * 100, b.stock > 3 ? "#d8b040" : "#e05a40", `Meals ${b.stock}/12`); y += 22;
        if (b.stock < 12) btn(c, x, y, 160, `REFILL $${(12 - b.stock) * (it.feeder === "c" ? 35 : 15)}`, () => run(Sim.refill(b), "build"));
        y += 34;
      }
      if (it.upkeep) { bodyText(c, `Upkeep $${it.upkeep} per month`, x, y, 13, SOFT, "left"); y += 20; }
      if (it.info) { y = wrap(c, it.info, x, y, w, 17, 13, SOFT); }
      if (!b.fixed) btn(c, x, PY + panelH - 40, 170, `DEMOLISH +$${U.fmt((it.cost || 0) * 0.5)}`, () => { Sim.apply("demolish", b.i, b.j); A.sfx("demolish"); R.puff(b.i + b.n / 2, b.j + b.n / 2); sel = null; }, "rgba(110,60,40,0.85)");
    } else if (sel.fence != null) {
      const k = sel.fence, ft = S.fence[k];
      if (!ft) { sel = null; return; }
      const it = ft === 2 ? ITEMS.fence_s : ITEMS.fence_w;
      frame(c, 150);
      txt(c, it.name.toUpperCase(), x, y, 22, GOLD, "left"); y += 32;
      bar(c, x, y, w, (S.fhp[k] / it.hp) * 100, S.fhp[k] / it.hp < 0.4 ? "#e05a40" : "#70c060", "Condition"); y += 30;
      if (S.fhp[k] < it.hp) btn(c, x, y, 150, `REPAIR $${Math.ceil(it.cost * 0.5)}`, () => { const r = Sim.apply(ft === 2 ? "fence_s" : "fence_w", k % Sim.N, (k / Sim.N) | 0); A.sfx(r.ok ? "fence" : "deny"); });
      else bodyText(c, ft === 2 && S.power === false ? "No power during the storm!" : "In perfect shape.", x, y + 10, 13, ft === 2 && S.power === false ? "#ff9a80" : SOFT, "left");
    } else if (sel.region != null) {
      const r = S.regions[sel.region];
      if (!r || !r.encl) { sel = null; return; }
      const animals = Object.entries(r.count || {}).map(([k, v]) => `${v} ${SPECIES[k].name}`).join(", ") || "No animals yet – pick one in the toolbar and click inside.";
      frame(c, Math.max(220, 142 + 18 * lineCount(c, animals, w, 13)));
      txt(c, "ENCLOSURE", x, y, 22, GOLD, "left"); y += 30;
      bodyText(c, `${r.walk.length} tiles · cover ${Math.round(r.forest * 100)}% · water ${r.water}`, x, y, 14, "#fff", "left"); y += 22;
      bodyText(c, check(r.water > 0) + " Water", x, y, 13, r.water > 0 ? "#90e070" : "#ff8070", "left"); y += 19;
      bodyText(c, check(r.feed.h.length > 0) + " Plant feeder" + (r.feed.h.length ? ` (${r.feed.h.reduce((a, b) => a + b.stock, 0)} meals)` : ""), x, y, 13, r.feed.h.length ? "#90e070" : "#c0c0c0", "left"); y += 19;
      bodyText(c, check(r.feed.c.length > 0) + " Meat feeder" + (r.feed.c.length ? ` (${r.feed.c.reduce((a, b) => a + b.stock, 0)} meals)` : ""), x, y, 13, r.feed.c.length ? "#90e070" : "#c0c0c0", "left"); y += 26;
      wrap(c, animals, x, y, w, 18, 13, SOFT);
    }
  }

  /* ---------- world input ---------- */
  function overUI(m) {
    if (m.y < 46 || m.y > H - BAR) return true;
    if (panelH && inRect(m, PX, PY, PW, panelH)) return true;
    if (toast && inRect(m, W / 2 - 200, 60, 400, 200)) return true;
    return false;
  }
  function lineTiles(a, b) {
    const out = [], di = b[0] - a[0], dj = b[1] - a[1];
    if (Math.abs(di) >= Math.abs(dj)) for (let s = 0; s <= Math.abs(di); s++) out.push([a[0] + s * Math.sign(di), a[1]]);
    else for (let s = 0; s <= Math.abs(dj); s++) out.push([a[0], a[1] + s * Math.sign(dj)]);
    return out;
  }
  const SFX_OF = { path: "path", fence: "fence", deco: "plant", terra: "water", demolish: "demolish", obj: "build" };
  function applyTiles(tiles) {
    const it = ITEMS[tool]; let spent = 0, n = 0, why = "";
    for (const [i, j] of tiles) {
      const r = Sim.apply(tool, i, j, flip);
      if (r.ok) { spent += r.cost; n++; if (n % 3 === 1) R.puff(i + 0.5, j + 0.5); }
      else if (r.why) why = r.why;
    }
    if (n) { A.sfx(SFX_OF[it.kind] || "build"); if (spent) R.text(tiles[tiles.length - 1][0] + 0.5, tiles[tiles.length - 1][1] + 0.5, "-$" + U.fmt(spent), "rgba(255,190,170,A)"); }
    else if (why) { A.sfx("deny"); flash(why); }
  }
  function flash(s) { lastMsg = { s, t: 0 }; }
  function clickWorld(m, ti, tj) {
    const S = Sim.S, it = ITEMS[tool];
    if (it.kind === "dart") {
      const p = R.pick(m.x, m.y);
      if (p && p.dino) { if (Sim.dart(p.dino)) { A.sfx("dart"); R.text(p.dino.x, p.dino.y, "-$100", "rgba(255,190,170,A)"); if (p.dino.state === "sleep") A.sfx("sleep"); } else { A.sfx("deny"); flash("Not enough money"); } }
      else { A.sfx("dart"); flash("Missed – click on a dinosaur"); }
      return;
    }
    if (it.kind === "select") {
      const p = R.pick(m.x, m.y);
      panelMode = null;
      if (p && (p.dino || p.guest)) { sel = p.dino ? { dino: p.dino } : { guest: p.guest }; A.sfx("select"); if (p.dino) Sim.onEvent("roar", p.dino); return; }
      if (!Sim.inMap(ti, tj)) { sel = null; return; }
      const k = idx(ti, tj);
      if (S.occ[k]) { sel = { b: Sim.byId(S.occ[k]) }; A.sfx("select"); return; }
      if (S.fence[k]) { sel = { fence: k }; A.sfx("select"); return; }
      const r = S.regions[S.region[k]];
      if (r && r.encl) { sel = { region: r.id }; A.sfx("select"); return; }
      sel = null; return;
    }
    if (it.kind === "obj" || it.kind === "dino") {
      const r = Sim.apply(tool, ti, tj, flip);
      if (r.ok) {
        A.sfx(it.kind === "dino" ? "hatch" : "build");
        const f = it.kind === "obj" ? Sim.footprint(it, ti, tj) : { i: ti, j: tj, n: 1 };
        R.puff(f.i + f.n / 2, f.j + f.n / 2); R.text(f.i + f.n / 2, f.j + f.n / 2, "-$" + U.fmt(r.cost), "rgba(255,190,170,A)");
        if (it.kind === "dino" && S.dinos.filter((d) => d.sp === it.sp).length === 1) say(`Your first ${SPECIES[it.sp].name} has hatched!`);
      } else { A.sfx("deny"); if (r.why) flash(r.why); }
      return;
    }
    if (LINE.has(it.kind)) drag = { a: [ti, tj] };
  }
  function setTool(k) {
    if (locked(k)) { A.sfx("deny"); flash(`Becomes available on island ${ITEMS[k].lv}`); return; }
    tool = tool === k && k !== "select" ? "select" : k; drag = null; A.sfx("tool");
    if (tool !== "select") { sel = null; if (panelMode !== "lab") panelMode = null; }
  }
  function setCat(k) {
    if (k === "select") { cat = "select"; tool = "select"; drag = null; A.sfx("tool"); return; }
    cat = cat === k ? "select" : k; A.sfx("tool");
  }
  function playInput(dt) {
    const m = I.mouse, S = Sim.S, cam = R.cam;
    const ks = I.keys, pan = (720 / cam.z) * dt;
    if (ks.has("ArrowLeft") || ks.has("KeyA")) cam.x -= pan;
    if (ks.has("ArrowRight") || ks.has("KeyD")) cam.x += pan;
    if (ks.has("ArrowUp") || ks.has("KeyW")) cam.y -= pan;
    if (ks.has("ArrowDown") || ks.has("KeyS")) cam.y += pan;
    if (m.rclicked || m.mclicked) rdown = { x: m.x, y: m.y, moved: 0 };
    if ((m.buttons & 6) && rdown) { const dx = m.x - lastMouse.x, dy = m.y - lastMouse.y; cam.x -= dx / cam.z; cam.y -= dy / cam.z; rdown.moved += Math.abs(dx) + Math.abs(dy); }
    if (rdown && !(m.buttons & 6)) { if (rdown.moved < 6) { if (drag) drag = null; else if (tool !== "select") { tool = "select"; A.sfx("tool"); } else { sel = null; panelMode = null; } } rdown = null; }
    const zoomBy = (f, sx, sy) => {
      const nz = U.clamp(cam.z * f, U.clamp(1500 / (Sim.N * 64), 0.22, 0.5), 2);
      const wx = (sx - W / 2) / cam.z + cam.x, wy = (sy - H / 2) / cam.z + cam.y;
      cam.z = nz; cam.x = wx - (sx - W / 2) / nz; cam.y = wy - (sy - H / 2) / nz;
    };
    if (m.wheel && !overUI(m)) zoomBy(Math.pow(0.88, m.wheel), m.x, m.y);
    if (I.rep.has("KeyQ")) zoomBy(1 / 1.12, W / 2, H / 2);
    if (I.rep.has("KeyE")) zoomBy(1.12, W / 2, H / 2);
    R.clampCam();
    lastMouse = { x: m.x, y: m.y };
    if (I.pressed.has("Space")) speed = speed ? 0 : 1;
    if (I.pressed.has("Digit1")) speed = 1;
    if (I.pressed.has("Digit2")) speed = 2;
    if (I.pressed.has("Digit3")) speed = 4;
    if (I.pressed.has("KeyR")) { flip = !flip; A.sfx("tool"); }
    if (I.pressed.has("KeyT")) { cat = "tools"; setTool("dart"); }
    if (I.pressed.has("KeyX") || I.pressed.has("Delete")) { cat = "tools"; setTool("demolish"); }
    if (I.pressed.has("KeyV")) { view = (view + 1) % VIEWS.length; A.sfx("tool"); }
    if (I.pressed.has("F5")) saveGame();
    const [fi, fj] = R.toTile(m.x, m.y), ti = Math.floor(fi), tj = Math.floor(fj);
    hover = overUI(m) ? null : [ti, tj];
    if (m.clicked) {
      if (m.y < 46) topClick(m);
      else if (m.y > H - BAR) {
        const cb = CAT_BTN.find((b) => inRect(m, b.x, b.y, b.w, b.h));
        if (cb) setCat(cb.c.k);
        else { const b = itemButtons().find((b) => inRect(m, b.x, b.y, b.w, b.h)); if (b) setTool(b.k); }
      } else if (toast && inRect(m, W / 2 - 200, 60, 400, 200)) toast = null;
      else if (panelH && inRect(m, PX, PY, PW, panelH)) { const b = panelButtons.find((b) => inRect(m, b.x, b.y, b.w, b.h)); if (b) { A.sfx("menuOk"); b.act(); } }
      else {
        const n = S.news.find((n) => n.rect && n.t < 14 && inRect(m, ...n.rect));
        if (n && n.i != null) { R.centerOn(n.i, n.j); A.sfx("select"); }
        else clickWorld(m, ti, tj);
      }
    }
    if (drag && !(m.buttons & 1)) { applyTiles(lineTiles(drag.a, [ti, tj])); drag = null; }
  }

  /* ---------- preview of the tool, overlays ---------- */
  function underlay(c) {
    const S = Sim.S, it = ITEMS[tool];
    const showEncl = ["fence", "dino", "obj", "terra"].includes(it.kind) || (sel && sel.region != null) || view === 2;
    if (showEncl) {
      c.globalAlpha = view === 2 ? 0.28 : 0.16;
      for (const r of S.regions) {
        if (!r.encl) continue;
        let col = sel && sel.region === r.id ? "#ffe070" : "#80ff70";
        if (view === 2) { const ds = S.dinos.filter((d) => d.region === r.id && !d.dead); if (ds.length) { const cf = ds.reduce((a, d) => a + d.comfort, 0) / ds.length; col = cf > 70 ? "#60e060" : cf > 45 ? "#f0c040" : "#f05040"; } }
        c.fillStyle = col;
        for (const k of r.tiles) { R.tileDiamond(c, k % Sim.N, (k / Sim.N) | 0); c.fill(); }
      }
      c.globalAlpha = 1;
    }
    if (view === 1) {
      for (let k = 0; k < S.fence.length; k++) if (S.fence[k]) {
        const max = S.fence[k] === 2 ? ITEMS.fence_s.hp : ITEMS.fence_w.hp, f = U.clamp(S.fhp[k] / max, 0, 1);
        c.fillStyle = `rgba(${Math.round(255 * (1 - f))},${Math.round(220 * f)},40,0.6)`;
        R.tileDiamond(c, k % Sim.N, (k / Sim.N) | 0); c.fill();
      }
    }
    hoverInfo = null;
    if (!hover || it.kind === "select" || it.kind === "dart") return;
    let tiles;
    if (drag) tiles = lineTiles(drag.a, hover);
    else if (it.kind === "obj") { const f = Sim.footprint(it, hover[0], hover[1]); tiles = []; for (let j = f.j; j < f.j + f.n; j++) for (let i = f.i; i < f.i + f.n; i++) tiles.push([i, j]); }
    else tiles = [hover];
    c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 1;
    for (let j = hover[1] - 4; j <= hover[1] + 4; j++) for (let i = hover[0] - 4; i <= hover[0] + 4; i++) if (Sim.inMap(i, j)) { R.tileDiamond(c, i, j); c.stroke(); }
    let ok = true, cost = 0, why = "";
    if (it.kind === "obj" || it.kind === "dino") { const r = Sim.check(tool, hover[0], hover[1]); ok = r.ok && r.cost <= S.money; cost = r.cost || 0; why = r.ok ? (r.cost > S.money ? "Not enough money" : "") : r.why; }
    else for (const [i, j] of tiles) { const r = Sim.check(tool, i, j); if (r.ok) cost += r.cost; }
    for (const [i, j] of tiles) {
      if (!Sim.inMap(i, j)) continue;
      const r = it.kind === "obj" || it.kind === "dino" ? { ok } : Sim.check(tool, i, j);
      c.fillStyle = r.ok ? (tool === "demolish" ? "rgba(255,90,60,0.45)" : "rgba(120,255,120,0.35)") : r.skip ? "rgba(255,255,255,0.1)" : "rgba(255,70,50,0.45)";
      R.tileDiamond(c, i, j); c.fill();
    }
    hoverInfo = { cost, why, n: tiles.length };
  }
  function ghost() {
    const it = ITEMS[tool];
    if (!hover || drag || (it.kind !== "obj" && it.kind !== "dino")) return null;
    if (it.kind === "dino") return { d: hover[0] + hover[1] + 1, draw: (c) => { const [x, y] = R.toScreen(hover[0] + 0.5, hover[1] + 0.5); R.spr(c, it.sp + "_w0", x, y, R.cam.z * 0.6, false, 0.6); } };
    const f = Sim.footprint(it, hover[0], hover[1]);
    return { d: f.i + f.j + f.n + 0.5, draw: (c) => { const [x, y] = f.n === 1 ? R.toScreen(f.i + 0.88, f.j + 0.88) : R.toScreen(f.i + f.n, f.j + f.n); R.spr(c, it.spr, x, y, R.cam.z, flip, 0.65); } };
  }

  /* ---------- the month toast ---------- */
  function drawToast(c) {
    if (!toast) return;
    toast.t += 1 / 60;
    if (toast.t > 9) { toast = null; return; }
    const f = toast.f, inc = f.entry + f.shops + (f.rides || 0), exp = f.build + f.upkeep + f.food + f.other + (f.staff || 0), x = W / 2 - 200, y = 60;
    c.globalAlpha = Math.min(1, (9 - toast.t) * 2);
    c.fillStyle = "rgba(14,22,14,0.93)"; c.beginPath(); c.roundRect(x, y, 400, 200, 10); c.fill(); c.strokeStyle = "rgba(200,190,140,0.7)"; c.stroke();
    txt(c, `MONTH ${f.month + 1} REPORT`, W / 2, y + 24, 22, GOLD);
    const rows = [["Entry fees", f.entry], ["Shops", f.shops], ["Attractions", f.rides || 0], ["Building", -f.build], ["Upkeep", -f.upkeep], ["Wages", -(f.staff || 0)], ["Animal food", -f.food], ["Other", -f.other]];
    rows.forEach(([l, v], n) => { const xx = x + 24 + (n % 2) * 190, yy = y + 56 + ((n / 2) | 0) * 22; bodyText(c, l, xx, yy, 14, SOFT, "left"); bodyText(c, (v < 0 ? "-$" : "$") + U.fmt(Math.abs(v)), xx + 166, yy, 14, v >= 0 ? "#a8e090" : "#ffb0a0", "right"); });
    txt(c, `RESULT ${inc - exp >= 0 ? "+" : "-"}$${U.fmt(Math.abs(inc - exp))}`, W / 2, y + 170, 22, inc - exp >= 0 ? "#a8e090" : "#ff9080");
    c.globalAlpha = 1;
  }

  /* ---------- play state ---------- */
  States.play = {
    t: 0, paused: false,
    pauseMenu: makeMenu([
      { label: "RESUME", action: () => { States.play.paused = false; } },
      { label: "SAVE GAME", action: () => { saveGame(); } },
      { label: "ALMANAC", action: () => UI.go("almanac", { back: "play" }) },
      { label: "HOW TO PLAY", action: () => UI.go("controls", { back: "play" }) },
      { label: "OPTIONS", action: () => UI.go("options", { back: "play" }) },
      { label: "GIVE UP THIS ISLAND", hidden: () => !Sim.S || !Sim.S.campaign, action: () => { States.play.paused = false; Sim.S.over = "failed"; } },
      { label: "SAVE AND QUIT", action: () => { saveGame(true); States.play.paused = false; inGame = false; UI.go("title"); } },
    ], 230),
    enter(arg) { XA.Main.setCursor(true); if (arg && arg.resume) { this.paused = !arg.run; return; } this.paused = false; },
    pause() { if (!this.paused) { this.paused = true; this.pauseMenu.sel = 0; A.sfx("menuBack"); } },
    input(dt) {
      if (this.paused) { if (I.hit("pause") && this.t > 0) { this.paused = false; return; } menuInput(this.pauseMenu); return; }
      if (I.hit("pause")) {
        if (drag) drag = null; else if (tool !== "select") { tool = "select"; A.sfx("tool"); } else if (sel || panelMode) { sel = null; panelMode = null; } else this.pause();
        return;
      }
      playInput(dt);
    },
    update(dt) {
      if (this.paused) return;
      this.t += dt;
      const S = Sim.S;
      for (let n = 0; n < speed; n++) { Sim.update(dt); if (S.over) break; }
      if (lastMsg) lastMsg.t += dt;
      if (S.stars !== lastStars) {
        if (S.stars > lastStars && S.stars >= 1 && Math.floor(S.stars) > Math.floor(lastStars)) { A.sfx("star"); say(`Your park now has ${Math.floor(S.stars)} star${S.stars >= 2 ? "s" : ""}!`); S.news.unshift({ text: `Your park is rated ${Math.floor(S.stars)} star${S.stars >= 2 ? "s" : ""}!`, kind: "info", t: 0 }); }
        lastStars = S.stars;
      }
      if (S.storm > 0 && speed && Math.random() < dt * 0.25) { R.flash = 1; A.sfx("thunder"); }
      const loose = S.dinos.some((d) => d.escaped && d.state !== "crate" && d.state !== "sleep");
      A.playSong(loose ? "escape" : S.storm > 0 ? "storm" : "park");
      if (S.over) { inGame = false; UI.go("islandover"); }
    },
    draw(ctx) {
      const t = this.t, S = Sim.S;
      R.draw(ctx, t, { under: underlay, ghost: ghost(), sel: sel && (sel.dino || sel.guest), selB: sel && sel.b, view });
      R.weather(ctx, t);
      drawTop(ctx);
      drawNews(ctx);
      if (!drawSteps(ctx)) drawGoals(ctx);
      drawPanel(ctx);
      drawToast(ctx);
      drawToolbar(ctx, t);
      const m = I.mouse, it = ITEMS[tool];
      if (hover && it.kind !== "select" && hoverInfo) {
        const s = it.kind === "dart" ? "Click an escaped dinosaur" : hoverInfo.why ? hoverInfo.why : hoverInfo.cost ? "$" + U.fmt(hoverInfo.cost) : "";
        if (s) { ctx.font = `700 14px ${BODY}`; const w = ctx.measureText(s).width + 16; ctx.fillStyle = "rgba(10,16,10,0.85)"; ctx.beginPath(); ctx.roundRect(m.x + 16, m.y + 14, w, 22, 5); ctx.fill(); bodyText(ctx, s, m.x + 24, m.y + 25, 14, hoverInfo.why ? "#ff9a80" : "#fff", "left"); }
      }
      if (lastMsg && lastMsg.t < 2.5) { ctx.globalAlpha = Math.min(1, (2.5 - lastMsg.t) * 2); bodyText(ctx, lastMsg.s, W / 2, H - BAR - 28, 20, "#ffd0a0"); ctx.globalAlpha = 1; }
      tooltip(ctx);
      if (speed === 0 && !this.paused && PW < 400) txt(ctx, "PAUSED", W / 2, toast ? 282 : 76, 26, GOLD);
      if (S.broke && !S.sandbox) bodyText(ctx, "In debt! The island closes if you are still in debt at the end of the month.", W / 2, H - BAR - 52, 17, "#ff8070");
      if (this.paused) { ctx.fillStyle = "rgba(8,14,8,0.7)"; ctx.fillRect(0, 0, W, H); txt(ctx, "PAUSED", W / 2, 150, 72, GOLD); menuDraw(ctx, this.pauseMenu, performance.now() / 1000); }
    },
  };

  /* ---------- end of an island ---------- */
  function unlockText(level) {
    const isl = level + 1, out = [];
    for (const k in SPECIES) if (SPECIES[k].lv === isl) out.push(SPECIES[k].name);
    for (const k in ITEMS) if (ITEMS[k].lv === isl && ITEMS[k].kind !== "dino" && k !== "select") out.push(ITEMS[k].name);
    return out.join(", ");
  }
  States.islandover = {
    t: 0,
    enter() {
      this.t = 0; const S = Sim.S;
      this.won = S.over === "won";
      this.score = Sim.score();
      G.run.score = G.run.cheated || G.cheat || S.sandbox ? 0 : this.score;
      if (S.campaign) {
        try { localStorage.removeItem(SAVE.campaign); } catch (e) { /* ignore */ }
        if (this.won) { const p = progress(); if (S.level + 1 > p.done) XA.Store.set("campaign", { done: S.level + 1 }); }
      }
      A.playSong(this.won ? "won" : "lost");
      if (this.won) { A.sfx("star"); say(S.level === LEVELS.length - 1 ? "Incredible! You built the greatest dinosaur park in the world!" : `Island complete! ${LEVELS[S.level + 1].name} is now open.`, { force: true }); }
      else say("The island had to close. Try again!", { force: true });
    },
    input() { if (this.t > 1.5 && (I.mouse.clicked || I.hit("confirm") || I.hit("back"))) { A.sfx("menuOk"); if (G.run.score > 0) UI.finishRun(); else UI.go("islands"); } },
    update(dt) { this.t += dt; },
    draw(ctx) {
      const S = Sim.S;
      R.draw(ctx, this.t);
      ctx.fillStyle = "rgba(8,14,8,0.74)"; ctx.fillRect(0, 0, W, H);
      const L = S.campaign ? LEVELS[S.level] : null;
      txt(ctx, this.won ? "ISLAND COMPLETE!" : "ISLAND CLOSED", W / 2, 96, 64, this.won ? GOLD : "#ff9070");
      if (L) bodyText(ctx, `Island ${S.level + 1}: ${L.name}`, W / 2, 148, 22, SOFT);
      for (let i = 0; i < 5; i++) star(ctx, W / 2 - 104 + i * 52, 200, 22, U.clamp(S.stars - i, 0, 1));
      panel(ctx, W / 2 - 300, 248, 600, 310);
      const left = this.won ? Math.max(0, S.monthsLimit - S.month) : 0;
      const rows = [["Money", "$" + U.fmt(S.money)], ["Park value (half)", "$" + U.fmt(S.value * 0.5)], ["Rating", `${S.stars.toFixed(1)} stars × 10,000`], ["Guests", `${S.guestsTotal} × 10`], ["Months to spare", `${left} × 5,000`]];
      rows.forEach(([a, b], n) => { bodyText(ctx, a, W / 2 - 270, 286 + n * 40, 22, SOFT, "left"); bodyText(ctx, b, W / 2 + 270, 286 + n * 40, 22, "#fff", "right"); });
      txt(ctx, `SCORE ${U.fmt(this.score)}`, W / 2, 520, 40, GOLD);
      if (this.won && L && S.level < LEVELS.length - 1) wrap(ctx, `New on the next island: ${unlockText(S.level + 1)}`, W / 2, 590, 1000, 22, 17, "#a8e090", "center");
      if (this.t > 1.5) bodyText(ctx, "Click to continue", W / 2, 660, 22, SOFT);
    },
  };

  /* ---------- campaign: choose an island ---------- */
  const startImg = new Image(); let startOk = false;
  startImg.onload = () => { startOk = true; }; startImg.src = "assets/bg/start.webp";
  function paintedBack(c, t, dark = 0.55) {
    if (startOk) { const z = 1.04 + Math.sin(t * 0.2) * 0.02; c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.drawImage(startImg, -W / 2, -H / 2, W, H); c.restore(); }
    else { c.fillStyle = "#183020"; c.fillRect(0, 0, W, H); }
    c.fillStyle = `rgba(8,14,8,${dark})`; c.fillRect(0, 0, W, H);
  }
  function goalText(t, v) {
    return t === "stars" ? `Rating of ${v} stars` : t === "species" ? `${v} different species` : t === "guests" ? `${v} guests in the park at once` : t === "has" ? `Show a ${SPECIES[v].name}` : t === "value" ? `Park value $${U.fmt(v)}` : t === "money" ? `$${U.fmt(v)} in the bank` : `Monthly income $${U.fmt(v)}`;
  }
  States.islands = {
    t: 0, sel: 0, rows: [],
    enter() { this.t = 0; this.sel = Math.min(progress().done, LEVELS.length - 1) + (saveInfo("campaign") ? 1 : 0); XA.Main.setCursor(true); },
    items() {
      const p = progress(), save = saveInfo("campaign"), out = [];
      if (save) out.push({ kind: "load", label: `CONTINUE ISLAND ${save.level + 1}` });
      LEVELS.forEach((L, n) => out.push({ kind: "level", n, label: `${n + 1}. ${L.name.toUpperCase()}`, open: n <= p.done }));
      out.push({ kind: "back", label: "BACK" });
      return out;
    },
    pick(it) {
      if (it.kind === "back") { A.sfx("menuBack"); UI.go("title"); return; }
      if (it.kind === "load") { A.sfx("menuOk"); if (!loadGame("campaign")) A.sfx("deny"); return; }
      if (!it.open) { A.sfx("deny"); return; }
      A.sfx("menuOk"); newGame({ level: it.n });
    },
    input() {
      const list = this.items();
      if (I.hit("back")) { A.sfx("menuBack"); UI.go("title"); return; }
      if (I.hit("up")) { this.sel = (this.sel + list.length - 1) % list.length; A.sfx("menuMove"); }
      if (I.hit("down")) { this.sel = (this.sel + 1) % list.length; A.sfx("menuMove"); }
      this.sel = U.clamp(this.sel, 0, list.length - 1);
      if (I.hit("confirm")) { this.pick(list[this.sel]); return; }
      const m = I.mouse;
      this.rows.forEach((r, n) => { if (inRect(m, r.x, r.y, r.w, r.h)) { if (this.sel !== n && (m.dx || m.dy || m.moved)) this.sel = n; if (m.clicked) { this.sel = n; this.pick(list[n]); } } });
    },
    update(dt) { this.t += dt; },
    draw(ctx) {
      paintedBack(ctx, this.t);
      txt(ctx, "CAMPAIGN", W / 2, 58, 50, GOLD);
      const list = this.items(), done = progress().done; this.rows = [];
      let y = 100;
      list.forEach((it, n) => {
        const r = { x: 60, y, w: 430, h: 44 }; this.rows.push(r);
        const on = n === this.sel;
        ctx.fillStyle = on ? "rgba(196,120,40,0.9)" : "rgba(14,22,14,0.74)"; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.fill();
        const col = it.kind === "level" && !it.open ? "#7a8270" : "#fff";
        txt(ctx, it.label, r.x + 18, r.y + 23, 20, col, "left");
        if (it.kind === "level") bodyText(ctx, it.open ? (it.n < done ? "✔ done" : "open") : "locked", r.x + r.w - 16, r.y + 23, 14, it.open ? (it.n < done ? "#a8e090" : GOLD) : "#7a8270", "right");
        y += 50;
      });
      const it = list[this.sel], n = it.kind === "level" ? it.n : it.kind === "load" ? saveInfo("campaign").level : -1;
      if (n >= 0) {
        const L = LEVELS[n], x = 520, w = 700;
        ctx.fillStyle = "rgba(14,22,14,0.88)"; ctx.beginPath(); ctx.roundRect(x, 100, w, 540, 10); ctx.fill(); ctx.strokeStyle = "rgba(200,190,140,0.6)"; ctx.stroke();
        txt(ctx, `ISLAND ${n + 1}: ${L.name.toUpperCase()}`, x + 24, 132, 28, GOLD, "left");
        let yy = wrap(ctx, L.text, x + 24, 174, w - 48, 24, 18, SOFT);
        yy += 10; txt(ctx, "GOALS", x + 24, yy, 18, GOLD, "left"); yy += 28;
        for (const [t2, v] of L.goals) { bodyText(ctx, "•  " + goalText(t2, v), x + 30, yy, 17, "#fff", "left"); yy += 26; }
        yy += 6; bodyText(ctx, `${L.months} months  ·  Start money $${U.fmt(L.money)}  ·  Island ${L.size} × ${L.size}`, x + 24, yy, 15, SOFT, "left"); yy += 34;
        txt(ctx, n === 0 ? "YOU START WITH" : "NEW ON THIS ISLAND", x + 24, yy, 18, GOLD, "left"); yy += 26;
        wrap(ctx, unlockText(n), x + 24, yy, w - 48, 22, 16, "#a8e090");
        if (it.kind === "load") { const s = saveInfo("campaign"); bodyText(ctx, `Saved game: day ${s.day + 1} · ${new Date(s.saved).toLocaleString()}`, x + 24, 616, 14, "#7fd0ff", "left"); }
      }
      bodyText(ctx, "Complete an island to open the next one · Enter / click starts · Esc goes back", W / 2, 690, 17, SOFT);
    },
  };

  /* ---------- sandbox: a big island, free building, own rules ---------- */
  const SIZES = [80, 112, 144], MONEY = [30000, 100000, 250000, 1000000, Infinity];
  const SB = Object.assign({ size: 1, money: 2, escapes: true, hunt: true, unlock: true, upkeep: true }, XA.Store.get("sandbox", {}));
  const onOff = (v) => (v ? "ON" : "OFF");
  const sbSave = () => XA.Store.set("sandbox", SB);
  const toggle = (k) => () => { SB[k] = !SB[k]; sbSave(); A.sfx("menuMove"); };
  States.sandbox = {
    t: 0,
    menu: makeMenu([
      { label: "LOAD SAVED SANDBOX", hidden: () => !saveInfo("sandbox"), action: () => { if (!loadGame("sandbox")) A.sfx("deny"); } },
      { label: () => `ISLAND  ◂ ${["NORMAL", "LARGE", "HUGE"][SB.size]} ▸`, adjust: (d) => { SB.size = (SB.size + d + 3) % 3; sbSave(); A.sfx("menuMove"); } },
      { label: () => `MONEY  ◂ ${MONEY[SB.money] === Infinity ? "UNLIMITED" : "$" + U.fmt(MONEY[SB.money])} ▸`, adjust: (d) => { SB.money = (SB.money + d + MONEY.length) % MONEY.length; sbSave(); A.sfx("menuMove"); } },
      { label: () => `DINOSAURS BREAK OUT  ◂ ${onOff(SB.escapes)} ▸`, adjust: toggle("escapes") },
      { label: () => `CARNIVORES HUNT  ◂ ${onOff(SB.hunt)} ▸`, adjust: toggle("hunt") },
      { label: () => `FULL DNA FOR ALL SPECIES  ◂ ${onOff(SB.unlock)} ▸`, adjust: toggle("unlock") },
      { label: () => `MONTHLY COSTS  ◂ ${onOff(SB.upkeep)} ▸`, adjust: toggle("upkeep") },
      { label: "START NEW SANDBOX", action: () => newGame({ sandbox: true, size: SIZES[SB.size], money: MONEY[SB.money], escapes: SB.escapes, hunt: SB.hunt, unlock: SB.unlock, upkeep: SB.upkeep }) },
      { label: "BACK", action: () => UI.go("title") },
    ], 160, 660, 46, 7),
    enter() { this.t = 0; this.menu.sel = 0; XA.Main.setCursor(true); },
    input() { if (I.hit("back")) { A.sfx("menuBack"); UI.go("title"); return; } menuInput(this.menu); },
    update(dt) { this.t += dt; },
    draw(ctx) {
      paintedBack(ctx, this.t, 0.62);
      txt(ctx, "SANDBOX", W / 2, 80, 60, GOLD);
      bodyText(ctx, "Every animal and building, a big island, no time limit – your own rules.", W / 2, 124, 20, SOFT);
      menuDraw(ctx, this.menu, this.t);
      const s = saveInfo("sandbox");
      if (s) bodyText(ctx, `Saved sandbox: island ${s.N} × ${s.N}, day ${s.day + 1}, ${new Date(s.saved).toLocaleString()}`, W / 2, 662, 15, "#7fd0ff");
      bodyText(ctx, "Left / right changes a setting · Enter starts · Esc goes back", W / 2, 692, 17, SOFT);
    },
  };

  // title menu: continue, campaign, sandbox
  const lastSave = () => { const a = saveInfo("campaign"), b = saveInfo("sandbox"); if (!a && !b) return null; return !b || (a && a.saved > b.saved) ? "campaign" : "sandbox"; };
  States.title.menu.items = [
    { label: () => (lastSave() === "sandbox" ? "CONTINUE SANDBOX" : "CONTINUE"), hidden: () => !lastSave(), action: () => { if (!loadGame(lastSave())) A.sfx("deny"); } },
    { label: "CAMPAIGN", action: () => UI.go("islands") },
    { label: "SANDBOX", action: () => UI.go("sandbox") },
    { label: "ALMANAC", action: () => UI.go("almanac") },
    { label: "HOW TO PLAY", action: () => UI.go("controls") },
    { label: "OPTIONS", action: () => UI.go("options") },
    { label: "HIGHSCORES", action: () => UI.go("highscores") },
  ];
  States.title.menu.y = 322; States.title.menu.h = 44; States.title.menu.gap = 5;
  const titleEnter = States.title.enter;
  States.title.enter = function () { inGame = false; titleEnter.call(this); };

  // the painted start screen (only the boot screen)
  XA.Gfx = {
    drawStart(c, t) {
      if (!startOk) return false;
      const z = 1.03 + Math.sin(t * 0.25) * 0.02;
      c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.drawImage(startImg, -W / 2, -H / 2, W, H); c.restore();
      const g = c.createLinearGradient(0, H - 170, 0, H); g.addColorStop(0, "rgba(8,16,10,0)"); g.addColorStop(1, "rgba(8,16,10,0.75)");
      c.fillStyle = g; c.fillRect(0, H - 170, W, 170);
      const g2 = c.createLinearGradient(0, 0, 0, 200); g2.addColorStop(0, "rgba(8,16,10,0.45)"); g2.addColorStop(1, "rgba(8,16,10,0)");
      c.fillStyle = g2; c.fillRect(0, 0, W, 200);
      logo(c, t, 92);
      return true;
    },
  };

  XA.Game = { newGame, loadGame, saveGame, get tool() { return tool; }, setTool, setCat, get speed() { return speed; }, set speed(v) { speed = v; }, select: (s) => { sel = s; }, set panel(v) { panelMode = v; }, set view(v) { view = v; } };
})(window.XA);
