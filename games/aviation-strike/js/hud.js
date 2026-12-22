/* Aviation Strike: the battle display – unit card with portrait, command tiles, specials, minimap, objectives, control
   groups, messages, banners, unit markers and the opening titles. It draws on the 2D canvas above the 3D picture (and
   above the 2D map); play.js handles the clicks. */
"use strict";

(function (AS) {
  const { U, D, G, Input: I } = AS;
  const HUD = (AS.Hud = {});
  const AMB = "#ffb63d", TXT = "#e6ecf1", DIM = "#93a0ab", OK = "#7dff8a", BAD = "#ff6352", BLUE = "#6ad1ff";
  const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const hot = (r) => inRect(I.m.x, I.m.y, r);
  let P = null;

  /* ---------- icons (drawn by code, 24 x 24) ---------- */
  const line = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const circ = (c, x, y, r, fill, a0 = 0, a1 = U.TAU) => { c.beginPath(); c.arc(x, y, r, a0, a1); fill ? c.fill() : c.stroke(); };
  const poly = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const ICONS = {
    amove(c) { circ(c, 12, 12, 7); line(c, 12, 2, 12, 7); line(c, 12, 17, 12, 22); line(c, 2, 12, 7, 12); line(c, 17, 12, 22, 12); circ(c, 12, 12, 1.8, 1); },
    stop(c) { poly(c, 8, 3, 16, 3, 21, 8, 21, 16, 16, 21, 8, 21, 3, 16, 3, 8); },
    hold(c) { c.beginPath(); c.moveTo(12, 2.5); c.lineTo(20, 5.5); c.lineTo(20, 12); c.quadraticCurveTo(19, 18.5, 12, 21.5); c.quadraticCurveTo(5, 18.5, 4, 12); c.lineTo(4, 5.5); c.closePath(); c.stroke(); line(c, 12, 7, 12, 17); line(c, 8, 11, 16, 11); },
    fire(c) { for (const x of [6, 12, 18]) { c.beginPath(); c.moveTo(x - 2, 20); c.lineTo(x - 2, 9); c.quadraticCurveTo(x, 2, x + 2, 9); c.lineTo(x + 2, 20); c.closePath(); c.fill(); } },
    holdfire(c) { ICONS.fire(c); c.save(); c.strokeStyle = BAD; c.lineWidth = 3; line(c, 3, 21, 21, 3); c.restore(); },
    dig(c) { line(c, 2, 15, 7, 15, 9, 20, 15, 20, 17, 15, 22, 15); line(c, 4, 11, 8, 6, 12, 10, 16, 6, 20, 11); },
    land(c) { circ(c, 12, 16, 6); line(c, 10, 13.5, 10, 18.5); line(c, 14, 13.5, 14, 18.5); line(c, 10, 16, 14, 16); line(c, 12, 1.5, 12, 7.5); line(c, 9, 5, 12, 8, 15, 5); },
    rtb(c) { c.strokeRect(4, 4, 9, 17); c.fillRect(6, 6.5, 5, 4); line(c, 13, 12, 16.5, 12, 16.5, 18, 19.5, 18, 19.5, 8, 16.5, 5); },
    unload(c) { line(c, 3, 12, 3, 21, 21, 21, 21, 12); line(c, 12, 3, 12, 16); line(c, 7.5, 11.5, 12, 16, 16.5, 11.5); },
    farp(c) { line(c, 2, 20, 12, 5, 22, 20, 2, 20); line(c, 12, 5, 12, 2); line(c, 9, 20, 12, 13, 15, 20); },
    para(c) { c.beginPath(); c.arc(12, 11, 9, Math.PI, 0); c.closePath(); c.stroke(); line(c, 3, 11, 12, 20, 21, 11); line(c, 9, 11, 12, 20, 15, 11); circ(c, 12, 20.5, 1.8, 1); },
    uav(c) { line(c, 12, 3, 12, 20); poly(c, 12, 7, 22, 13, 22, 15, 12, 12.5, 2, 15, 2, 13); line(c, 8, 20, 16, 20); circ(c, 12, 4, 1.8, 1); },
    recon(c) { c.beginPath(); c.moveTo(2, 12); c.quadraticCurveTo(12, 2, 22, 12); c.quadraticCurveTo(12, 22, 2, 12); c.stroke(); circ(c, 12, 12, 3.4); circ(c, 12, 12, 1.3, 1); },
    go(c) { line(c, 2, 19, 8, 9, 12, 14, 16, 5, 22, 19, 2, 19); },
    sight(c) { circ(c, 12, 12, 9); circ(c, 12, 12, 4.5); circ(c, 12, 12, 1.5, 1); },
    aa(c) { c.beginPath(); c.arc(12, 20, 10, Math.PI, 0); c.closePath(); c.stroke(); line(c, 12, 20, 18, 5); poly(c, 19.5, 1.5, 20, 7, 15.6, 5.4); },
    box(c) { c.setLineDash([3.5, 2.5]); c.strokeRect(3.5, 5.5, 17, 13); c.setLineDash([]); },
    pause(c) { c.fillRect(6, 4, 4, 16); c.fillRect(14, 4, 4, 16); },
    play(c) { poly(c, 7, 3.5, 20, 12, 7, 20.5); },
    fast(c) { poly(c, 3, 4.5, 12, 12, 3, 19.5); poly(c, 12, 4.5, 21, 12, 12, 19.5); },
    menu(c) { for (const y of [6, 12, 18]) line(c, 4, y, 20, y); },
    rotl(c) { circ(c, 12, 12, 7.5, 0, -0.6, 4); poly(c, 14, 3.6, 21, 4, 17.5, 10); },
    rotr(c) { circ(c, 12, 12, 7.5, 0, -0.86, 3.74); c.save(); c.translate(24, 0); c.scale(-1, 1); poly(c, 14, 3.6, 21, 4, 17.5, 10); c.restore(); },
    cam(c) { c.strokeRect(3, 7, 12, 10); poly(c, 16, 12, 21.5, 8, 21.5, 16); circ(c, 9, 12, 2, 1); },
    clock(c) { circ(c, 12, 12, 9); line(c, 12, 6.5, 12, 12, 16, 14); },
  };
  D.icon = function (c, name, x, y, s, col) {
    const f = ICONS[name]; if (!f) return;
    c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.strokeStyle = c.fillStyle = col || TXT; c.lineWidth = 2; c.lineJoin = c.lineCap = "round"; f(c); c.restore();
  };
  // map symbols of the units (in the manner of the NATO symbols), centred at x, y
  D.symbol = function (c, icon, x, y, w, col, sel) {
    const h = w * 0.66, X = x - w / 2, Y = y - h / 2;
    c.save(); c.fillStyle = "rgba(8,11,14,0.78)"; c.fillRect(X - 1, Y - 1, w + 2, h + 2); c.fillStyle = col; c.globalAlpha = 0.6; c.fillRect(X, Y, w, h); c.globalAlpha = 1;
    c.strokeStyle = sel ? "#fff" : col; c.lineWidth = sel ? 1.8 : 1.3; c.strokeRect(X, Y, w, h); c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 1.3;
    const oval = () => { c.beginPath(); c.ellipse(x, y, w * 0.31, h * 0.27, 0, 0, U.TAU); c.stroke(); };
    if (icon === "tank") oval();
    else if (icon === "inf") { line(c, X, Y, X + w, Y + h); line(c, X + w, Y, X, Y + h); }
    else if (icon === "ifv") { oval(); line(c, X, Y, X + w, Y + h); line(c, X + w, Y, X, Y + h); }
    else if (icon === "arty") circ(c, x, y, h * 0.16, 1);
    else if (icon === "mlrs") { circ(c, x, y + h * 0.16, h * 0.13, 1); line(c, x - h * 0.2, y - h * 0.08, x, y - h * 0.3, x + h * 0.2, y - h * 0.08); }
    else if (icon === "spaag" || icon === "sam") { c.beginPath(); c.arc(x, Y + h, w * 0.36, Math.PI, 0); c.stroke(); }
    else if (icon === "recon") line(c, X, Y + h, X + w, Y);
    else if (icon === "farp") D.text(c, "H", x, y + 1, h * 0.8, "#fff", "center", 700);
    else { c.beginPath(); c.moveTo(x - w * 0.32, y - h * 0.24); c.lineTo(x + w * 0.32, y + h * 0.24); c.lineTo(x + w * 0.32, y - h * 0.24); c.lineTo(x - w * 0.32, y + h * 0.24); c.closePath(); icon === "drone" || icon === "uav" ? c.stroke() : c.fill(); }
    c.restore();
  };
  const PIC = new Map();
  const PICID = { farpDE: "farp", farpRU: "farp", farpUS: "farp", farpCN: "farp" };
  function portrait(type) {
    const id = PICID[type] || (AS.TYPES[type].farp ? "farp" : type); let im = PIC.get(id);
    if (!im) { im = new Image(); im.src = "assets/units/" + id + ".webp"; PIC.set(id, im); }
    return im.complete && im.naturalWidth ? im : null;
  }
  const hpCol = (f) => (f > 0.6 ? OK : f > 0.3 ? "#ffd36a" : BAD);
  const shadow = (c, on) => { c.shadowColor = on ? "rgba(0,0,0,0.9)" : "transparent"; c.shadowBlur = on ? 5 : 0; };
  function bar(c, x, y, w, h, f, col) { // in segments
    c.fillStyle = "rgba(0,0,0,0.55)"; c.fillRect(x, y, w, h); const n = Math.max(4, Math.round(w / 11)), s = w / n; c.fillStyle = col;
    for (let i = 0; i < n; i++) { const k = U.clamp(f * n - i, 0, 1); if (k > 0) c.fillRect(x + i * s + 0.5, y + 1, (s - 1.5) * k, h - 2); }
  }

  /* ---------- layout ---------- */
  const M = 10, CARD = { w: 322, h: 122 }, MW = 234, MH = 156, TILE = { w: 60, h: 52 };
  HUD.miniRect = () => ({ x: U.W - M - MW, y: U.H - M - MH, w: MW, h: MH });
  const cardRect = () => ({ x: M, y: U.H - M - CARD.h, w: CARD.w, h: CARD.h });
  HUD.group = (d) => (P.groups[d] || []).map((id) => G.byId(id)).filter((u) => u && u.alive && !u.inside);

  // all buttons of the display: { label, icon, key, on, active, disabled, cd, x, y, w, h, kind }
  HUD.buttons = function (P0, act) {
    P = P0;
    const S = G.S, sel = P.selected(), W = U.W, H = U.H, list = [];
    const t = (icon, label, key, on, o) => list.push(Object.assign({ kind: "tile", icon, label, key, on, w: TILE.w, h: TILE.h }, o || {}));
    if (sel.length) {
      const ground = sel.some((u) => !u.t.air && !u.t.farp), heli = sel.some((u) => u.t.heli), inf = sel.some((u) => u.t.dig);
      if (ground || heli) t("amove", "Attack-move", "A", () => P.cmd("amove"), { active: P.mode === "amove" });
      t("stop", "Stop", "S", () => P.cmd("stop"));
      if (ground) t("hold", "Hold", "H", () => P.cmd("hold"), { active: sel.every((u) => u.holdPos) });
      if (sel.some((u) => u.t.weapons.length)) { const free = sel.every((u) => u.fireAtWill); t(free ? "fire" : "holdfire", free ? "Fire at will" : "Hold fire", "X", () => P.cmd("fire"), { active: !free }); }
      if (inf) { const dg = sel.filter((u) => u.t.dig), busy = dg.some((u) => u.digT > 0), dug = !busy && dg.every((u) => u.dig > 0); t("dig", busy ? "Digging…" : dug ? "Dug in" : "Dig in", "D", () => P.cmd("dig"), { active: dug || busy }); }
      if (heli) { t("land", "Land", "L", () => P.cmd("land"), { active: P.mode === "land" }); t("rtb", "To FARP", "R", () => P.cmd("rtb")); }
      if (sel.some((u) => u.t.cap)) t("unload", "Unload", "U", () => P.cmd("unload"), { active: P.mode === "unload" });
      const f = sel.find((u) => u.t.farp);
      if (f) t("farp", { deployed: "Pack up", mobile: "Set up", packing: "Packing…", deploying: "Setting up" }[f.farpState], "P", () => P.cmd("farp"), { disabled: f.farpState === "packing" || f.farpState === "deploying" });
      if (P.is3d) t("cam", "Follow", "C", () => act.chase(), { active: AS.R3.chase != null });
    }
    const x0 = M + CARD.w + 8, xr = W - M - MW - 8 - 74 - 8, cols = Math.max(2, Math.floor((xr - x0 + 4) / (TILE.w + 4))), rows = Math.ceil(list.length / cols);
    list.forEach((b, i) => { b.x = x0 + (i % cols) * (TILE.w + 4); b.y = H - M - (rows - Math.floor(i / cols)) * (TILE.h + 4) + 4; });
    // specials: a column beside the minimap
    const sp = S.specials, sx = W - M - MW - 8 - 74, sy = H - M - MH;
    const s3 = [
      { icon: "para", label: "Paras", n: sp.para.left, on: () => P.special("para"), disabled: sp.para.left <= 0, active: P.mode === "para" },
      { icon: "uav", label: "Attack UAV", on: () => P.special("uav"), cd: sp.uav.cd / sp.uav.max, left: sp.uav.cd, disabled: sp.uav.cd > 0, active: P.mode === "uav" },
      { icon: "recon", label: "Recon UAV", on: () => P.special("recon"), cd: sp.recon.cd / sp.recon.max, left: sp.recon.cd, disabled: sp.recon.cd > 0, active: P.mode === "recon" },
    ];
    s3.forEach((b, i) => list.push(Object.assign(b, { kind: "tile", special: true, x: sx, y: sy + i * (MH + 4) / 3, w: 74, h: (MH + 4) / 3 - 4 })));
    // overlays above the minimap
    const ob = [["go", "Go", "G", () => act.toggle("go"), P.ov.go], ["sight", "Range", "V", () => act.toggle("sight"), P.ov.sight], ["aa", "AD", "T", () => act.toggle("aa"), P.ov.aa], ["box", "Box", "", () => { I.boxMode = !I.boxMode; }, I.boxMode]];
    ob.forEach(([icon, label, key, on, active], i) => list.push({ kind: "mini", icon, label, key, on, active, x: W - M - MW + i * (MW + 4) / 4, y: H - M - MH - 32, w: (MW + 4) / 4 - 4, h: 28 }));
    // top right: view and time
    const tb = [["pause", () => act.speed(P.speed ? 0 : 1), P.speed === 0, "Pause", "Space"], ["play", () => act.speed(1), P.speed === 1, "Normal speed", ""], ["fast", () => act.speed(2), P.speed === 2, "Double speed", ""], ["menu", () => { P.menu = true; }, false, "Menu", "Esc"]];
    if (P.is3d) tb.unshift(["rotl", () => AS.R3.rotate(P, 0.5), false, "Turn the view", "Q"], ["rotr", () => AS.R3.rotate(P, -0.5), false, "Turn the view", "E"]);
    tb.forEach(([icon, on, active, tip, key], i) => list.push({ kind: "top", icon, on, active, tip, label: tip, key, x: W - M - (tb.length - i) * 38 + 4, y: M, w: 34, h: 32 }));
    // the card: several units as small portraits, a click picks one kind
    if (sel.length > 1) {
      const r = cardRect(); sortSel(sel).slice(0, 14).forEach((u, i) => list.push({ kind: "unit", u, label: "", on: () => act.pick(u), x: r.x + 10 + (i % 7) * 43, y: r.y + 28 + Math.floor(i / 7) * 45, w: 40, h: 42 }));
    }
    // control groups above the card
    let gx = M; for (let d = 1; d <= 9; d++) { const g = HUD.group(d); if (!g.length) continue; list.push({ kind: "group", d, g, label: "", on: () => act.group(d), x: gx, y: H - M - CARD.h - 30, w: 44, h: 24 }); gx += 48; }
    if (P.coach) for (const b of AS.Coach.buttons()) list.push(Object.assign({ kind: "plain" }, b));
    return list;
  };
  const sortSel = (sel) => sel.slice().sort((a, b) => (a.type < b.type ? -1 : a.type > b.type ? 1 : a.id - b.id));
  // is the point on the display?
  HUD.over = (x, y) => {
    if (HUD.hidden) return false;
    const list = P && P.btns ? P.btns : [];
    if (list.some((b) => inRect(x, y, b)) || inRect(x, y, HUD.miniRect())) return true;
    if (y < 54 && Math.abs(x - U.W / 2) < 190) return true;
    return (P.selected().length > 0 || P.info != null) && inRect(x, y, cardRect());
  };

  function drawBtn(c, b) {
    const h = hot(b), on = !b.disabled;
    if (b.kind === "plain") { D.button(c, b, h && on); return; }
    if (b.kind === "unit") {
      const u = b.u, im = portrait(u.type); c.fillStyle = h ? "rgba(90,108,124,0.75)" : "rgba(40,50,60,0.65)"; c.fillRect(b.x, b.y, b.w, b.h);
      if (im) c.drawImage(im, b.x + 1, b.y - 1, 38, 38); else D.symbol(c, u.t.icon, b.x + 20, b.y + 17, 24, D.SIDE[u.side]);
      const f = u.hp / u.t.hp; c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(b.x + 2, b.y + b.h - 6, b.w - 4, 4); c.fillStyle = hpCol(f); c.fillRect(b.x + 2, b.y + b.h - 6, (b.w - 4) * f, 4);
      if (h) { c.strokeStyle = AMB; c.lineWidth = 1.5; c.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); } return;
    }
    if (b.kind === "group") {
      D.cut(c, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 6); c.fillStyle = h ? "rgba(74,90,104,0.92)" : "rgba(16,21,26,0.8)"; c.fill(); c.strokeStyle = "rgba(190,210,225,0.24)"; c.lineWidth = 1; c.stroke();
      D.text(c, String(b.d), b.x + 10, b.y + 13, 15, AMB, "center", 700); D.text(c, "×" + b.g.length, b.x + 29, b.y + 13, 14, TXT, "center", 700); return;
    }
    const g = c.createLinearGradient(0, b.y, 0, b.y + b.h), top = b.kind === "top";
    if (b.active) { g.addColorStop(0, "rgba(255,182,61,0.55)"); g.addColorStop(1, "rgba(180,104,16,0.55)"); } else if (h && on) { g.addColorStop(0, "rgba(82,100,116,0.92)"); g.addColorStop(1, "rgba(44,55,66,0.92)"); } else { g.addColorStop(0, "rgba(34,43,52,0.80)"); g.addColorStop(1, "rgba(13,17,22,0.86)"); }
    D.cut(c, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 7); c.fillStyle = g; c.fill(); c.strokeStyle = (h && on) || b.active ? AMB : "rgba(190,210,225,0.22)"; c.lineWidth = 1; c.stroke();
    const col = on ? (b.special ? "#ffe2ae" : TXT) : "#66717b";
    if (top) { D.icon(c, b.icon, b.x + b.w / 2 - 9, b.y + b.h / 2 - 9, 18, b.active ? "#fff" : col); return; }
    if (b.kind === "mini") { D.icon(c, b.icon, b.x + 5, b.y + 6, 16, b.active ? "#fff" : col); D.text(c, b.label, b.x + 25, b.y + 15, 13, b.active ? "#fff" : col, "left", 700); return; }
    D.icon(c, b.icon, b.x + b.w / 2 - 11, b.y + (b.h > 50 ? 7 : 6), 22, b.active ? "#fff" : col);
    D.text(c, b.label, b.x + b.w / 2, b.y + b.h - 10, b.label.length > 10 ? 11 : 12, b.active ? "#fff" : col, "center", 700);
    if (b.key) D.text(c, b.key, b.x + b.w - 9, b.y + 9, 11, AMB, "center", 700);
    if (b.n != null) D.text(c, "×" + b.n, b.x + b.w - 11, b.y + 10, 12, on ? AMB : "#66717b", "center", 700);
    if (b.cd > 0) { // the time until it is ready runs down like a clock
      c.save(); D.cut(c, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 7); c.clip(); c.fillStyle = "rgba(0,0,0,0.55)"; c.beginPath(); c.moveTo(b.x + b.w / 2, b.y + b.h / 2); c.arc(b.x + b.w / 2, b.y + b.h / 2, 70, -Math.PI / 2 + U.TAU * (1 - b.cd), Math.PI * 1.5); c.closePath(); c.fill(); c.restore();
      D.text(c, U.fmtTime(b.left), b.x + b.w / 2, b.y + b.h / 2 - 3, 15, "#fff", "center", 700);
    }
  }

  /* ---------- the unit card ---------- */
  function card(c) {
    const S = G.S, sel = P.selected(), r = cardRect();
    let u = sel.length === 1 ? sel[0] : null;
    if (!sel.length) { const e = P.info != null && G.byId(P.info); if (e && e.alive && G.spotted(S.player, e)) u = e; else {
      shadow(c, true); D.text(c, I.touch ? "Tap a unit to select it, tap the ground to move" : "Click or drag a box: select  ·  right-click: move or attack", M + 2, U.H - 20, 14, "#dfe6ec", "left", 700); shadow(c, false); return; } }
    D.panel(c, r.x, r.y, r.w, r.h, 0.78);
    if (!u) {
      const n = new Map(); for (const q of sel) n.set(q.t.name, (n.get(q.t.name) || 0) + 1);
      let s = [...n].map(([k, v]) => v + "× " + k).join(" · "); c.font = `600 13px ${D.FONT}`; while (c.measureText(s).width > r.w - 124 && s.length > 8) s = s.slice(0, -2);
      D.text(c, sel.length + " UNITS", r.x + 11, r.y + 15, 14, AMB, "left", 700); D.text(c, s, r.x + 80, r.y + 15, 13, DIM, "left", 600);
      if (sel.length > 14) D.text(c, "+" + (sel.length - 14), r.x + r.w - 12, r.y + 15, 13, TXT, "right", 700);
      return;
    }
    const T = u.t, own = u.side === S.player, px = 104;
    // the portrait on a dark ground in the colour of the side
    const g = c.createRadialGradient(r.x + 54, r.y + 52, 6, r.x + 54, r.y + 52, 66); g.addColorStop(0, own ? "rgba(70,110,160,0.55)" : "rgba(170,70,56,0.55)"); g.addColorStop(1, "rgba(10,14,18,0.2)"); c.fillStyle = g; c.fillRect(r.x + 6, r.y + 8, 96, r.h - 16);
    const im = portrait(u.type); if (im) c.drawImage(im, r.x + 5, r.y + 4, 98, 98); else D.symbol(c, T.icon, r.x + 54, r.y + 54, 52, D.SIDE[u.side]);
    const lvl = G.level(u); D.text(c, "★".repeat(lvl) + "☆".repeat(3 - lvl), r.x + 54, r.y + r.h - 13, 14, lvl ? AMB : "#5d6872", "center", 700);
    const x = r.x + px + 6, w = r.w - px - 16; let y = r.y + 16;
    c.font = `700 18px ${D.FONT}`; const big = c.measureText(T.name).width > w ? 15 : 18;
    D.text(c, T.name, x, y, big, own ? "#fff" : "#ffb0a6", "left", 700); y += 16; D.text(c, T.cls, x, y, 12, DIM, "left", 600); y += 15;
    const f = u.hp / T.hp; bar(c, x, y - 4, w - 46, 9, f, hpCol(f)); D.text(c, T.men ? G.men(u) + "/" + T.men : Math.round(f * 100) + " %", x + w, y, 13, "#fff", "right", 700); y += 13;
    if (T.heli || T.uav) { bar(c, x, y - 4, w - 46, 7, u.fuel / T.fuel, BLUE); D.text(c, U.fmtTime(u.fuel), x + w, y, 12, BLUE, "right", 700); y += 13; }
    if (own) T.weapons.forEach((wp, i) => {
      if (y > r.y + r.h - 17) return; const inf = u.ammo[i] === Infinity, k = inf ? 1 : u.ammo[i] / wp.am;
      c.font = `600 12px ${D.FONT}`; let nm = wp.name; while (c.measureText(nm).width > w - 44) nm = nm.slice(0, -1);
      D.text(c, nm, x, y, 12, k > 0 ? "#cfd8e0" : "#7a6a66", "left", 600); D.text(c, inf ? "∞" : String(Math.floor(u.ammo[i])), x + w, y, 13, k > 0.34 ? "#fff" : k > 0 ? "#ffd36a" : BAD, "right", 700); y += 13;
    });
    const st = state(u); if (st) { c.font = `600 12px ${D.FONT}`; let s = st; while (c.measureText(s).width > w + 2 && s.length > 4) s = s.slice(0, -2) + "…"; D.text(c, s, x, r.y + r.h - 10, 12, AMB, "left", 600); }
  }
  function state(u) {
    const T = u.t; let st = "";
    if (T.farp) st = { deployed: "Set up: helicopters refuel and rearm", mobile: "Packed up: P sets it up (45 s)", packing: "Packing up… " + Math.ceil(u.farpT) + " s", deploying: "Setting up… " + Math.ceil(u.farpT) + " s" }[u.farpState];
    else if (T.heli) st = u.downed ? "Out of fuel: needs a FARP" : u.servicing ? "Refuelling and rearming" : u.alt < 0.5 ? "Landed" : u.alt > 30 ? "Pop-up" : "Low level, in cover";
    else if (T.men) st = u.digT > 0 ? "Digging in…" : u.dig ? "Dug in (" + u.dig + ")" : u.speedNow > 0.3 ? "Moving" : "";
    if (u.cargo && u.cargo.length) st += (st ? " · " : "") + "Troops on board";
    if (!u.fireAtWill && u.side === G.S.player) st += (st ? " · " : "") + "Holding fire";
    return st;
  }

  /* ---------- top: time and objectives ---------- */
  function topBar(c) {
    const S = G.S, W = U.W, n = S.objectives.length, w = Math.max(236, 132 + n * 34), x = W / 2 - w / 2, left = S.scen.timeLimit - S.time;
    D.panel(c, x, M, w, 36, 0.78);
    D.icon(c, "clock", x + 11, M + 10, 16, left < 300 ? BAD : AMB); D.text(c, U.fmtTime(left), x + 33, M + 19, 20, left < 300 && (S.time * 2) % 2 < 1 ? BAD : "#fff", "left", 700);
    S.objectives.forEach((o, i) => { const ox = x + 116 + i * 34, col = D.SIDE[o.side], r = 11; diamond(c, ox, M + 18, r, col, o, i); if (Math.hypot(I.m.x - ox, I.m.y - M - 18) < 14) HUD.tip = [o.name + (o.side === S.player ? " – held" : ""), ox, M + 52]; });
    const held = S.objectives.filter((o) => o.side === S.player).length, def = S.scen.mode === "defend";
    shadow(c, true); D.text(c, def ? "HOLD " + S.scen.hold + " OF " + n : "TAKE ALL OBJECTIVES", W / 2, M + 47, 12, def && held < S.scen.hold ? BAD : "#dfe6ec", "center", 700);
    D.text(c, S.scen.title.toUpperCase(), M + 2, M + 12, 17, "#fff", "left", 700, D.LOGO); D.text(c, AS.ARMIES && AS.ARMIES[S.player] ? AS.ARMIES[S.player].name : "", M + 2, M + 30, 13, "#cfd8e0", "left", 600);
    if (P.speed === 0 && !P.menu && !P.result) { const a = 0.65 + 0.35 * Math.sin(performance.now() / 300); c.globalAlpha = a; D.text(c, "PAUSED", W / 2, 92, 30, AMB, "center", 400, D.LOGO); c.globalAlpha = 1; }
    shadow(c, false);
  }
  function diamond(c, x, y, r, col, o, i) {
    c.save(); c.translate(x, y); c.rotate(Math.PI / 4); const s = r * 0.76; c.fillStyle = "rgba(8,11,14,0.8)"; c.fillRect(-s - 1.5, -s - 1.5, 2 * s + 3, 2 * s + 3); c.fillStyle = col; c.globalAlpha = 0.85; c.fillRect(-s, -s, 2 * s, 2 * s);
    c.globalAlpha = 1; if (o.prog > 0 && o.taker) { c.fillStyle = D.SIDE[o.taker]; c.fillRect(-s, s - 2 * s * o.prog, 2 * s, 2 * s * o.prog); }
    if (o.contested && (performance.now() / 250) % 2 < 1) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(-s, -s, 2 * s, 2 * s); } c.restore();
    D.text(c, String.fromCharCode(65 + i), x, y + 1, r * 1.15, "#fff", "center", 700);
  }

  /* ---------- the minimap ---------- */
  function mini(c) {
    const S = G.S, r = HUD.miniRect();
    c.fillStyle = "rgba(8,11,14,0.9)"; c.fillRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
    c.drawImage(P.mini, r.x, r.y, r.w, r.h);
    c.globalAlpha = 0.6; c.imageSmoothingEnabled = true; c.drawImage(P.fogCv, r.x, r.y, r.w, r.h); c.globalAlpha = 1;
    const sx = r.w / S.map.w, sy = r.h / S.map.h;
    c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
    S.objectives.forEach((o, i) => diamond(c, r.x + o.x * sx, r.y + o.y * sy, 7.5, D.SIDE[o.side], o, i));
    for (const u of S.units) {
      if (!u.alive || u.inside || u.gone || (u.side !== S.player && !G.spotted(S.player, u))) continue;
      const x = r.x + u.x * sx, y = r.y + u.y * sy, s = u.t.men ? 2.6 : 3.6; c.fillStyle = "rgba(0,0,0,0.75)"; c.fillRect(x - s / 2 - 0.8, y - s / 2 - 0.8, s + 1.6, s + 1.6);
      c.fillStyle = u.side === S.player ? (P.sel.has(u.id) ? OK : "#69a9ff") : "#ff5a4a"; if (u.t.air) { c.beginPath(); c.moveTo(x, y - s * 0.9); c.lineTo(x + s * 0.8, y + s * 0.6); c.lineTo(x - s * 0.8, y + s * 0.6); c.fill(); } else c.fillRect(x - s / 2, y - s / 2, s, s);
    }
    // where something was hit
    for (const q of HUD.pings) { const k = q.t / 2.2; c.strokeStyle = q.col; c.globalAlpha = 1 - k; c.lineWidth = 1.6; c.beginPath(); c.arc(r.x + q.x * sx, r.y + q.y * sy, 3 + (k * 26) % 13, 0, U.TAU); c.stroke(); c.globalAlpha = 1; }
    if (P.is3d) { const fp = AS.R3.footprint(); c.strokeStyle = "rgba(255,255,255,0.95)"; c.lineWidth = 1.2; c.fillStyle = "rgba(255,255,255,0.08)"; c.beginPath(); fp.forEach((p, i) => (i ? c.lineTo(r.x + p.x * sx, r.y + p.y * sy) : c.moveTo(r.x + p.x * sx, r.y + p.y * sy))); c.closePath(); c.fill(); c.stroke(); }
    else { const a = P.toWorld(0, 0), b = P.toWorld(U.W, U.H); c.strokeStyle = "#fff"; c.lineWidth = 1; c.strokeRect(r.x + a.x * sx, r.y + a.y * sy, (b.x - a.x) * sx, (b.y - a.y) * sy); }
    c.restore();
    c.strokeStyle = "rgba(190,210,225,0.35)"; c.lineWidth = 1; c.strokeRect(r.x - 2.5, r.y - 2.5, r.w + 5, r.h + 5); c.fillStyle = AMB; c.fillRect(r.x - 3, r.y - 3, 26, 2);
  }

  /* ---------- things over the picture ---------- */
  HUD.pings = []; HUD.banners = []; HUD.tip = null;
  HUD.ping = (x, y, col) => { if (HUD.pings.length < 12) HUD.pings.push({ x, y, col, t: 0 }); };
  HUD.banner = (title, sub, col) => { HUD.banners.push({ title, sub, col, t: 0 }); if (HUD.banners.length > 3) HUD.banners.shift(); };
  function banners(c, dt) {
    const b = HUD.banners[0]; if (!b) return; b.t += dt; const L = 3.4; if (b.t > L) { HUD.banners.shift(); return; }
    const a = U.clamp(Math.min(b.t / 0.35, (L - b.t) / 0.6), 0, 1), e = 1 - Math.pow(1 - U.clamp(b.t / 0.45, 0, 1), 3), W = U.W, y = 128;
    c.save(); c.globalAlpha = a; const g = c.createLinearGradient(W / 2 - 340, 0, W / 2 + 340, 0); g.addColorStop(0, "rgba(6,9,12,0)"); g.addColorStop(0.3, "rgba(6,9,12,0.72)"); g.addColorStop(0.7, "rgba(6,9,12,0.72)"); g.addColorStop(1, "rgba(6,9,12,0)"); c.fillStyle = g; c.fillRect(W / 2 - 340, y - 30, 680, 62);
    c.fillStyle = b.col; const lw = 280 * e; c.fillRect(W / 2 - lw, y - 30, lw * 2, 2); c.fillRect(W / 2 - lw, y + 30, lw * 2, 2);
    D.text(c, b.title.toUpperCase(), W / 2, y - 7, 27, "#fff", "center", 400, D.LOGO); D.text(c, b.sub, W / 2, y + 17, 15, b.col, "center", 700); c.restore();
  }
  // bars of a unit; c is moved to the point above it
  HUD.unitBars = function (c, u, sel, far) {
    const S = G.S, own = u.side === S.player, f = u.hp / u.t.hp, w = 30;
    if (far) D.symbol(c, u.t.icon, 0, -5, 19, D.SIDE[u.side], sel);
    if (sel || f < 0.999 || !far) { const y = far ? 4 : -4; c.fillStyle = "rgba(4,6,8,0.8)"; c.fillRect(-w / 2 - 1, y, w + 2, 5); c.fillStyle = own ? hpCol(f) : "#ff6a5a"; c.fillRect(-w / 2, y + 1, w * f, 3); c.fillStyle = "rgba(4,6,8,0.8)"; for (let i = 1; i < 5; i++) c.fillRect(-w / 2 + (w * i) / 5 - 0.4, y + 1, 0.8, 3); if (u.t.heli && own) { c.fillStyle = "rgba(4,6,8,0.8)"; c.fillRect(-w / 2 - 1, y + 5, w + 2, 3); c.fillStyle = BLUE; c.fillRect(-w / 2, y + 5, w * (u.fuel / u.t.fuel), 2); } }
    if (far) return;
    const lvl = G.level(u); if (lvl) D.text(c, "★".repeat(lvl), w / 2 + 4, -2, 11, AMB, "left", 700);
    if (u.t.heli && own && u.lastFire > S.time - 3 && u.t.weapons.some((w2, i) => w2.popup && u.rl[i] > 0)) { c.strokeStyle = BAD; c.lineWidth = 1.4; c.beginPath(); c.arc(-w / 2 - 9, -1, 4, 0, U.TAU); c.moveTo(-w / 2 - 13, 3); c.lineTo(-w / 2 - 5, -5); c.stroke(); }
    if (u.cargo && u.cargo.length) D.text(c, "▣", -w / 2 - 9, -1, 12, BLUE, "center", 700);
    if (u.downed) D.text(c, "NO FUEL", 0, -13, 12, BAD, "center", 700);
    if (u.dig) D.text(c, "⛉".repeat(Math.min(2, Math.ceil(u.dig / 2))), -w / 2 - 7, -1, 11, "#c9d2da", "center", 700);
  };
  // objectives in the picture: a marker over the place, at the border of the screen when it is outside
  HUD.objectives = function (c, project) {
    const S = G.S, W = U.W, H = U.H;
    S.objectives.forEach((o, i) => {
      const p = project(o), m = 26, inside = p.front && p.x > m && p.x < W - m && p.y > 66 && p.y < H - 30;
      if (inside) { shadow(c, true); diamond(c, p.x, p.y, 12, D.SIDE[o.side], o, i); D.text(c, o.name, p.x, p.y + 23, 14, "#fff", "center", 700); shadow(c, false); return; }
      // the direction from the middle of the screen
      let dx = p.x - W / 2, dy = p.y - H / 2; if (!p.front) { dx = -dx; dy = Math.abs(dy) + 200; } const x1 = W / 2 - m, y0 = -(H / 2 - 70), y1 = H / 2 - 190, k = Math.min(x1 / Math.max(1, Math.abs(dx)), dy < 0 ? y0 / dy : y1 / Math.max(1, dy)), x = W / 2 + dx * k, y = H / 2 + dy * k, a = Math.atan2(dy, dx);
      c.globalAlpha = 0.85; diamond(c, x, y, 9, D.SIDE[o.side], o, i); c.fillStyle = D.SIDE[o.side]; c.save(); c.translate(x + Math.cos(a) * 15, y + Math.sin(a) * 15); c.rotate(a); poly(c, 5, 0, -3, -4.5, -3, 4.5); c.restore(); c.globalAlpha = 1;
    });
  };

  /* ---------- the opening titles ---------- */
  function intro(c) {
    const t = P.intro.t, L = P.intro.dur, W = U.W, H = U.H, b = 74 * U.clamp(Math.min(t / 0.4 + 0.4, (L - t) / 0.7), 0, 1), sc = P.scen;
    c.fillStyle = "#000"; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b);
    if (t < 1) { c.fillStyle = `rgba(0,0,0,${1 - t})`; c.fillRect(0, 0, W, H); }
    const a = U.clamp(Math.min((t - 0.7) / 0.7, (L - 0.5 - t) / 0.7), 0, 1); if (a > 0) {
      c.save(); c.globalAlpha = a; shadow(c, true); const x = 58, y = H - 168, n = Math.floor((t - 0.7) * 26), sub = (sc.campaign ? "BATTLE " + (sc.battle + 1) + " · " : "") + "2031 · " + (sc.mode === "defend" ? "HOLD THE LINE" : "ADVANCE TO CONTACT");
      c.fillStyle = AMB; c.fillRect(x - 16, y - 26, 4, 62); D.text(c, sc.title.toUpperCase().slice(0, n), x, y - 6, 38, "#fff", "left", 400, D.LOGO); D.text(c, sub.slice(0, Math.max(0, n - 6)), x, y + 27, 18, AMB, "left", 700); shadow(c, false); c.restore();
    }
    if (t > 1.2 && b > 40) D.text(c, I.touch ? "tap to skip" : "click or press a key to skip", W - 24, H - 24, 13, "#7f8a94", "right", 600);
  }

  /* ---------- everything together ---------- */
  HUD.reset = () => { HUD.pings = []; HUD.banners = []; HUD.tip = null; };
  HUD.draw = function (c, P0, dt) {
    P = P0; const S = G.S, W = U.W, H = U.H;
    for (const q of HUD.pings) q.t += dt; HUD.pings = HUD.pings.filter((q) => q.t < 2.2);
    if (P.intro) { intro(c); return; }
    if (HUD.hidden) return;
    HUD.tip = null;
    if (!P.is3d && P.hurt > 0) { const g = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62); g.addColorStop(0, "rgba(140,10,5,0)"); g.addColorStop(1, `rgba(140,10,5,${P.hurt * 0.5})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    topBar(c); card(c); mini(c);
    if (P.coach) AS.Coach.draw(c, P);
    for (const b of P.btns || []) drawBtn(c, b);
    // messages: the newest at the bottom, above the card
    const msgs = S.log.filter((l) => S.time - l.time < 12).slice(-5), y0 = H - M - CARD.h - (HUDgroups() ? 46 : 18);
    shadow(c, true); msgs.forEach((l, i) => { c.globalAlpha = U.clamp(1 - (S.time - l.time - 9) / 3, 0, 1); const y = y0 - (msgs.length - 1 - i) * 19; c.fillStyle = AMB; c.fillRect(M + 1, y - 6, 2.5, 12); D.text(c, l.text, M + 10, y, 15, "#f1f5f8", "left", 700); }); c.globalAlpha = 1; shadow(c, false);
    banners(c, dt);
    // hints at the cursor
    const hints = { amove: "Attack-move: click the destination", unload: "Unload: click a landing zone", land: "Land: click a place", para: "Paratroopers: click the drop zone", uav: "Attack UAV: click a spotted enemy", recon: "Recon UAV: click the area to watch" };
    if (P.mode) { shadow(c, true); D.icon(c, P.mode, I.m.x + 14, I.m.y + 10, 18, AMB); D.text(c, hints[P.mode] + " · right-click cancels", I.m.x + 38, I.m.y + 20, 14, AMB, "left", 700); shadow(c, false); }
    const b = (P.btns || []).find((q) => hot(q) && (q.kind === "tile" || q.kind === "top" || q.kind === "mini"));
    if (b && !I.touch) { const TIPS = { para: "Paratroopers: two squads jump over the drop zone, once per battle", uav: "Attack UAVs: ten drones strike one spotted enemy", recon: "Recon UAV: watches an area", go: "Where the selected unit can drive", sight: "Sight and weapon ranges of the selection", aa: "Reach of the known enemy air defence", box: "Drag boxes with one finger", cam: "Camera behind the unit" }; const s = (TIPS[b.icon] || b.tip || "") + (b.key ? (TIPS[b.icon] || b.tip ? "  [" + b.key + "]" : "") : ""); if (s.trim()) HUD.tip = [s, b.x + b.w / 2, b.kind === "top" ? b.y + b.h + 14 : b.y - 14]; }
    if (!HUD.tip && !P.box && !I.touch && !HUD.over(I.m.x, I.m.y) && !(P.coach && AS.Coach.over(I.m.x, I.m.y))) {
      const u = P.pick(I.m.x, I.m.y); P.hover = u ? u.id : null;
      if (u) HUD.tip = [u.t.name + (u.side === S.player ? "" : " (enemy)") + (u.t.men ? " · " + G.men(u) + " men" : ""), I.m.x + 10, I.m.y - 22, u.side === S.player ? "#fff" : "#ffb0a6", "left"];
    } else P.hover = null;
    if (HUD.tip) { const [s, x, y, col, al] = HUD.tip; c.font = `700 14px ${D.FONT}`; const w = c.measureText(s).width + 16, X0 = U.clamp(al === "left" ? x : x - w / 2, 4, W - w - 4); c.fillStyle = "rgba(8,11,14,0.9)"; c.fillRect(X0, y - 11, w, 22); c.fillStyle = AMB; c.fillRect(X0, y - 11, 2, 22); D.text(c, s, X0 + 8, y + 1, 14, col || "#fff", "left", 700); }
  };
  const HUDgroups = () => { for (let d = 1; d <= 9; d++) if (HUD.group(d).length) return true; return false; };
})(window.AS);
