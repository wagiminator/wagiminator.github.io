/* Ironfall: screens - loading, title, options, controls, play HUD, map and overlays, ending, highscores, name entry */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G, Store, Theme } = XA;
  const A = XA.Audio, I = XA.Input, As = XA.Assets, TL = XA.Phys.TL, T = XA.Phys.T;
  const W = U.W, H = U.H, TAU = U.TAU;
  const States = (XA.States = {});
  let setState = null; // provided by main.js
  XA.UI = { bind(fn) { setState = fn; } };

  const FONT = "'Press Start 2P', 'Courier New', monospace";
  // the font has 8 x 8 pixels per letter: size 16 gives letters made of the same pixels as the graphics
  function txt(ctx, s, x, y, size, color = "#fff", align = "center", shadow = true) {
    ctx.font = `${size}px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    const w = ctx.measureText(s).width;
    x = Math.round(align === "center" ? x - w / 2 : align === "right" ? x - w : x); y = Math.round(y + size / 2);
    if (shadow) { ctx.fillStyle = "rgba(0,0,0,0.85)"; const d = Math.max(2, size / 8); ctx.fillText(s, x + d, y + d); }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  // headline in chrome: sky above, sunset below
  function big(ctx, s, x, y, size, hot) {
    const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2), c = hot ? ["#fff0c0", "#ffb040", "#e04010", "#801008"] : ["#ffffff", "#8ac8ff", "#2a4a9a", "#ffb050"];
    g.addColorStop(0, c[0]); g.addColorStop(0.44, c[1]); g.addColorStop(0.5, c[2]); g.addColorStop(0.56, hot ? c[2] : "#e06018"); g.addColorStop(1, hot ? c[3] : c[3]);
    const d = size / 8;
    for (const [dx, dy] of [[-d, 0], [d, 0], [0, -d], [0, d], [d, d], [-d, -d], [d, -d], [-d, d], [d * 2, d * 2]]) txt(ctx, s, x + dx, y + dy, size, "#05060c", "center", false);
    txt(ctx, s, x, y, size, g, "center", false);
  }
  function panel(ctx, x, y, w, h, alpha = 0.8) {
    ctx.fillStyle = `rgba(8,10,20,${alpha})`; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#5a6a88"; ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y, 2, h);
    ctx.fillStyle = "#20283a"; ctx.fillRect(x, y + h - 2, w, 2); ctx.fillRect(x + w - 2, y, 2, h);
  }
  function icon(ctx, name, x, y, px = 2) {
    const f = As.FR[name], p = f && As.pages[f[0]]; if (!p) return;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(p, f[1], f[2], f[3], f[4], Math.round(x - f[3] * px / 2), Math.round(y - f[4] * px / 2), f[3] * px, f[4] * px);
  }
  function inRect(m, x, y, w, h) { return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h; }
  function wrap(ctx, s, x, y, w, lh, size, color = "#e8ecf6") {
    const n = Math.floor(w / size); let line = "", yy = y;
    for (const word of s.split(" ")) { const t = line ? line + " " + word : word; if (t.length > n && line) { txt(ctx, line, x, yy, size, color, "left"); line = word; yy += lh; } else line = t; }
    if (line) txt(ctx, line, x, yy, size, color, "left");
    return yy + lh;
  }
  XA.UI.txt = txt;
  const dim = (ctx, a = 0.55) => { ctx.fillStyle = `rgba(4,5,12,${a})`; ctx.fillRect(0, 0, W, H); };
  // full-screen picture (640 x 360 pixels)
  function art(ctx, name, dark = 0) {
    const im = As.img[name]; ctx.imageSmoothingEnabled = false;
    if (im) ctx.drawImage(im, 0, 0, W, H); else { ctx.fillStyle = "#0a0812"; ctx.fillRect(0, 0, W, H); }
    if (dark) dim(ctx, dark);
  }
  function logo(ctx, y, t) {
    const im = As.img.logo; if (!im) return big(ctx, "IRONFALL", 330, y + 90, 64);
    const w = im.width * 2, h = im.height * 2, x = 26;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x, y, w, h);
    // light sweep, cut out by the letters
    const sx = ((t * 0.32) % 2.2) * im.width * 1.3 - 40;
    if (sx < im.width + 40) {
      const c = logo.c || (logo.c = Object.assign(document.createElement("canvas"), { width: im.width, height: im.height })), g = c.getContext("2d");
      g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, c.width, c.height); g.fillStyle = "rgba(255,255,255,0.75)";
      for (let yy = 0; yy < im.height; yy += 2) g.fillRect(Math.round(sx - yy * 0.5), yy, 14, 2);
      g.globalCompositeOperation = "destination-in"; g.drawImage(im, 0, 0); ctx.drawImage(c, x, y, w, h);
    }
  }
  // embers rising over the title picture: moved once per step, so they do not depend on the frame rate
  const embers = [];
  function stepEmbers(dt) {
    if (embers.length < 46 && Math.random() < 0.4) embers.push({ x: U.rand(480, W), y: H + 6, vx: U.rand(-60, 10), vy: -U.rand(50, 150), p: U.rand(TAU), t: 0, l: U.rand(2, 5) });
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i]; e.t += dt; e.x += (e.vx + Math.sin(e.t * 3 + e.p) * 30) * dt; e.y += e.vy * dt; if (e.t > e.l) embers.splice(i, 1);
    }
  }
  function drawEmbers(ctx) {
    for (const e of embers) {
      ctx.fillStyle = e.t < e.l * 0.3 ? "#fff0a0" : e.t < e.l * 0.7 ? "#ff9a30" : "#c03010"; ctx.fillRect(Math.round(e.x / 2) * 2, Math.round(e.y / 2) * 2, e.p > 4 ? 4 : 2, e.p > 4 ? 4 : 2);
    }
  }

  /* ---------- Generic menu ---------- */
  function makeMenu(items, x, y, w = 420, h = 54, gap = 12) { return { items, sel: 0, x, y, w, h, gap }; }
  function menuIndexAt(m) {
    const ms = I.mouse;
    for (let i = 0; i < m.items.length; i++) if (inRect(ms, m.x - m.w / 2, m.y + i * (m.h + m.gap), m.w, m.h)) return i;
    return -1;
  }
  function menuInput(m) {
    const n = m.items.length;
    if (I.hit("up")) { m.sel = (m.sel + n - 1) % n; A.sfx("menuMove"); }
    if (I.hit("down")) { m.sel = (m.sel + 1) % n; A.sfx("menuMove"); }
    const hi = menuIndexAt(m);
    if (I.mouse.moved && hi >= 0 && hi !== m.sel) { m.sel = hi; A.sfx("menuMove"); }
    const it = m.items[m.sel];
    if (it.adjust) {
      if (I.hit("left")) it.adjust(-1);
      if (I.hit("right")) it.adjust(1);
      if (I.mouse.wheel && hi === m.sel) it.adjust(-I.mouse.wheel);
    }
    if (I.hit("confirm") || I.hit("fire") || (I.mouse.clicked && hi === m.sel && hi >= 0)) {
      if (it.action) { A.sfx("menuOk"); it.action(); }
      else if (it.adjust) it.adjust(1, true);
    }
  }
  function menuDraw(ctx, m, t) {
    m.items.forEach((it, i) => {
      const y = m.y + i * (m.h + m.gap), x = m.x - m.w / 2, sel = i === m.sel;
      if (sel) {
        ctx.fillStyle = Math.floor(t * 5) % 2 ? "rgba(224,96,24,0.75)" : "rgba(190,70,16,0.75)"; ctx.fillRect(x, y, m.w, m.h);
        ctx.fillStyle = "#ffd890"; ctx.fillRect(x, y, m.w, 2); ctx.fillStyle = "#6a2008"; ctx.fillRect(x, y + m.h - 2, m.w, 2);
      }
      txt(ctx, typeof it.label === "function" ? it.label() : it.label, m.x, y + m.h / 2 + 1, m.size || 24, sel ? "#ffffff" : "#c8d0e0");
    });
  }

  /* ---------- Highscores ---------- */
  const DEFAULT_HS = [["IRONMAN", 250000], ["STEEL", 200000], ["BLASTER", 160000], ["GYRO", 120000], ["LASER", 90000], ["REBOUND", 70000], ["DIAMOND", 50000], ["SPREAD", 30000], ["ROOKIE", 15000], ["CADET", 5000]]
    .map(([name, score], i) => ({ name, score, stage: Math.max(1, 10 - i), date: "" }));
  const HS = (XA.HS = {
    list() { const l = Store.get("scores", null); return Array.isArray(l) && l.length ? l : DEFAULT_HS.slice(); },
    rank(score) { if (score <= 0) return -1; const l = HS.list(); let i = 0; while (i < l.length && l[i].score >= score) i++; return i < 10 ? i : -1; },
    add(name, score, stage) {
      const l = HS.list();
      const e = { name, score, stage, date: new Date().toISOString().slice(0, 10) };
      l.push(e); l.sort((a, b) => b.score - a.score);
      const out = l.slice(0, 10);
      Store.set("scores", out);
      return out.indexOf(e);
    },
  });

  /* ---------- Loading and first key ---------- */
  States.boot = {
    t: 0,
    enter() { this.t = 0; },
    input() { if (As.ready && this.t > 0.2 && (I.pressed.size || I.mouse.clicked || I.pad.pressed.size)) { A.init(); setState("title"); } },
    update(dt) { this.t += dt; if (As.ready) stepEmbers(dt); },
    draw(ctx) {
      art(ctx, "title");
      if (As.ready) {
        logo(ctx, 14, this.t); drawEmbers(ctx);
        if (Math.floor(this.t * 1.8) % 2 === 0) txt(ctx, "PRESS ANY KEY", 300, H - 60, 24, "#fff0d0");
      } else {
        const f = As.total ? As.done / As.total : 0;
        panel(ctx, W / 2 - 204, H - 76, 408, 28); for (let i = 0; i < Math.floor(f * 25); i++) { ctx.fillStyle = i % 2 ? "#ff9a30" : "#ffc860"; ctx.fillRect(W / 2 - 198 + i * 16, H - 70, 12, 16); }
        txt(ctx, "LOADING", W / 2, H - 98, 16, "#ffd8a0");
      }
    },
  };

  /* ---------- Title ---------- */
  States.title = {
    t: 0, idle: 0, menu: null,
    enter() {
      this.t = 0; this.idle = 0; A.playSong("title"); XA.Main.setCursor(true); Fx.clear();
      const last = Math.min(G.reached(), G.STAGES.length - 1), items = [{ label: "START GAME", action: () => { G.newRun(0); setState("play", { stage: 0 }); } }];
      this.from = last;
      if (last > 0) items.push({ label: () => `STAGE < ${this.from + 1} >`, action: () => { G.newRun(this.from); setState("play", { stage: this.from }); }, adjust: (d) => { this.from = (this.from + d + last + 1) % (last + 1); A.sfx("menuMove"); } });
      items.push({ label: "HIGHSCORES", action: () => setState("highscores") }, { label: "OPTIONS", action: () => setState("options", "title") }, { label: "CONTROLS", action: () => setState("controls") });
      this.menu = makeMenu(items, 210, H - 34 - items.length * 38, 340, 34, 4);
    },
    input() { if (I.pressed.size || I.mouse.moved || I.pad.pressed.size || I.pad.dir.size) this.idle = 0; menuInput(this.menu); },
    update(dt) { this.t += dt; this.idle += dt; stepEmbers(dt); if (this.idle > 40) setState("highscores", { attract: true }); },
    draw(ctx) {
      const m = this.menu;
      art(ctx, "title"); logo(ctx, 14, this.t); drawEmbers(ctx);
      panel(ctx, m.x - m.w / 2 - 14, m.y - 12, m.w + 28, m.items.length * 38 + 20, 0.72);
      menuDraw(ctx, m, this.t);
      const it = m.items[m.sel]; if (it.adjust) { panel(ctx, m.x - m.w / 2 - 14, m.y - 46, m.w + 28, 32, 0.8); } if (it.adjust) txt(ctx, G.STAGES[this.from].name.toUpperCase(), m.x, m.y - 29, 16, "#ffd890");
      txt(ctx, "A TRIBUTE TO TURRICAN", W - 16, H - 40, 12, "#ffd8a0", "right");
      txt(ctx, "CC-BY-SA 3.0 WAGIMINATOR.GITHUB.IO", W - 16, H - 18, 12, "#d0d4e0", "right");
    },
  };

  /* ---------- Options ---------- */
  const lvl = (v) => "=".repeat(v) + "-".repeat(10 - v);
  const step = (v, d, w) => { v += d; return w && v > 10 ? 0 : U.clamp(v, 0, 10); };
  const onOff = (v) => (v ? "ON" : "OFF");
  States.options = {
    t: 0, back: "title",
    menu: Object.assign(makeMenu([
      { label: () => "MUSIC  " + lvl(A.musicLvl), adjust: (d, w) => { A.setMusicLvl(step(A.musicLvl, d, w)); A.sfx("menuMove"); } },
      { label: () => "SOUND  " + lvl(A.sfxLvl), adjust: (d, w) => { A.setSfxLvl(step(A.sfxLvl, d, w)); A.sfx("spread"); } },
      { label: () => "SOUNDTRACK  " + (A.sampled ? "SAMPLED" : "SYNTH"), adjust: () => { A.setSampled(!A.sampled); A.sfx("menuMove"); } },
      { label: () => "VOICE  " + onOff(A.voiceOn), adjust: () => { A.setVoice(!A.voiceOn); A.sfx("menuMove"); if (A.voiceOn) A.say("Voice on", { force: true }); } },
      { label: () => "SCANLINES  " + onOff(XA.Main.scanlines), adjust: () => { XA.Main.scanlines = !XA.Main.scanlines; Store.set("scanlines", XA.Main.scanlines); A.sfx("menuMove"); } },
      { label: () => "SCREEN SHAKE  " + onOff(XA.Main.shakeOn), adjust: () => { XA.Main.shakeOn = !XA.Main.shakeOn; Store.set("shake", XA.Main.shakeOn); A.sfx("menuMove"); } },
      { label: () => "FULLSCREEN  " + onOff(document.fullscreenElement), action: () => XA.Main.toggleFullscreen() },
      { label: "BACK", action: () => States.options.leave() },
    ], W / 2, 196, 640, 44, 8), { size: 24 }),
    enter(back) { this.t = 0; this.back = back || "title"; this.menu.sel = 0; XA.Main.setCursor(true); },
    leave() { if (this.back === "play") setState("play", { resume: true }); else setState(this.back); },
    input() { if (I.hit("back")) { A.sfx("menuBack"); this.leave(); return; } menuInput(this.menu); },
    update(dt) { this.t += dt; },
    draw(ctx) {
      if (this.back === "play") { G.draw(ctx); dim(ctx, 0.74); } else art(ctx, "title", 0.76);
      big(ctx, "OPTIONS", W / 2, 110, 48);
      menuDraw(ctx, this.menu, this.t);
      txt(ctx, "UP/DOWN SELECT   LEFT/RIGHT CHANGE   ESC BACK", W / 2, H - 40, 16, "#a0a8b8");
    },
  };

  /* ---------- Controls ---------- */
  const ROWS = [["ACTION", "KEYBOARD", "MOUSE", "GAMEPAD"], ["RUN, AIM, CROUCH", "ARROWS OR WASD", "MOVE: AIM", "STICK, D-PAD"], ["JUMP", "SPACE, K", "", "A"], ["FIRE", "J, X", "LEFT", "X, RT"], ["LIGHTNING BEAM", "L, C (HOLD)", "RIGHT", "Y, RB"],
    ["POWER LINE", "I, V", "MIDDLE", "LB, LT"], ["GYROSCOPE", "SHIFT, G", "WHEEL", "B"], ["DROP DOWN", "DOWN + JUMP", "", "DOWN + A"], ["LOOK UP / DOWN", "HOLD UP / DOWN", "", "HOLD"], ["DIVING BOOST", "SPACE, K", "", "A"], ["MAP", "TAB", "", "BACK"], ["PAUSE", "ESC, P", "", "START"]];
  States.controls = {
    t: 0, enter() { this.t = 0; },
    input() { if (this.t > 0.2 && (I.hit("back") || I.hit("confirm") || I.mouse.clicked)) { A.sfx("menuBack"); setState("title"); } },
    update(dt) { this.t += dt; },
    draw(ctx) {
      art(ctx, "title", 0.8); big(ctx, "CONTROLS", W / 2, 60, 40);
      panel(ctx, 60, 108, W - 120, 366);
      ROWS.forEach((r, i) => r.forEach((s, k) => txt(ctx, s, [80, 400, 720, 930][k], 130 + i * 29.5, 16, i === 0 ? "#ffb050" : k === 0 ? "#ffffff" : "#a8dcff", "left")));
      const L = ["RED SWITCHES OPEN GATES. SHOOT THEM. THE MAP SHOWS WHERE THEY ARE.", "DIAMOND BLOCKS, CRACKED ROCK AND SOME EMPTY PLACES HIDE BONUS ITEMS.", "THE GYROSCOPE IS INVINCIBLE, FITS THROUGH LOW TUNNELS AND DROPS MINES.", "THE BEAM TURNS WITH UP AND DOWN AND REACHES AROUND THE CORNER.", "FULLSCREEN: F   SOUND ON/OFF: M"];
      L.forEach((s, i) => txt(ctx, s, W / 2, 506 + i * 28, 14, "#d8dce8"));
      if (Math.floor(this.t * 2) % 2 === 0) txt(ctx, "PRESS FIRE TO RETURN", W / 2, H - 38, 16, "#ffd890");
    },
  };

  /* ---------- Highscore list ---------- */
  States.highscores = {
    t: 0, mark: -1, attract: false,
    enter(o) { this.t = 0; this.mark = o && o.mark !== undefined ? o.mark : -1; this.attract = !!(o && o.attract); A.playSong("title"); XA.Main.setCursor(true); },
    input() { if (this.t > 0.3 && (I.hit("back") || I.hit("confirm") || I.hit("fire") || I.mouse.clicked || (this.attract && I.pressed.size))) { A.sfx("menuBack"); setState("title"); } },
    update(dt) { this.t += dt; if (this.attract && this.t > 14) setState("title"); },
    draw(ctx) {
      art(ctx, "title", 0.78); big(ctx, "HIGHSCORES", W / 2, 84, 48);
      panel(ctx, W / 2 - 440, 140, 880, 480);
      ["RANK", "NAME", "STAGE", "SCORE"].forEach((s, i) => txt(ctx, s, W / 2 + [-420, -300, 120, 420][i], 168, 16, "#ffb050", i === 3 ? "right" : "left"));
      HS.list().slice(0, 10).forEach((e, i) => {
        const y = 210 + i * 40, x = Math.max(0, (0.25 + i * 0.05 - this.t) * 900), c = i === this.mark ? (Math.floor(this.t * 6) % 2 ? "#ffffff" : "#ffd040") : i < 3 ? "#fff0b0" : "#c8d0e0";
        txt(ctx, String(i + 1).padStart(2), W / 2 - 420 + x, y, 24, c, "left"); txt(ctx, e.name, W / 2 - 300 + x, y, 24, c, "left");
        txt(ctx, e.stage > G.STAGES.length ? "ALL" : String(e.stage), W / 2 + 130 + x, y, 24, c, "left"); txt(ctx, U.fmt(e.score), W / 2 + 420 + x, y, 24, c, "right");
      });
      txt(ctx, "SCORES ARE SAVED IN THIS BROWSER", W / 2, H - 44, 16, "#a0a8b8");
    },
  };

  /* ---------- Play ---------- */
  States.play = {
    paused: false, t: 0, done: false,
    pauseMenu: makeMenu([
      { label: "RESUME", action: () => { States.play.paused = false; } },
      { label: "OPTIONS", action: () => setState("options", "play") },
      { label: "QUIT TO TITLE", action: () => { States.play.paused = false; XA.Main.setCursor(true); setState("title"); } },
    ], W / 2, 330, 460),
    enter(o) {
      if (o && o.resume) { this.paused = true; return; }
      this.paused = false; this.t = 0; this.done = false;
      G.gameOverT = 0;
      G.startStage(o && o.stage !== undefined ? o.stage : 0);
      G.onGameOver = () => setState("gameover");
    },
    pause() { if (!this.paused && !(G.gameOverT > 0)) { this.paused = true; this.pauseMenu.sel = 0; A.sfx("menuBack"); if (window.speechSynthesis) speechSynthesis.cancel(); } },
    input() {
      if (this.paused) { if (I.hit("pause")) { this.paused = false; return; } menuInput(this.pauseMenu); return; }
      if (I.hit("map") || (G.showMap && (I.hit("pause") || I.hit("back")))) { G.showMap = !G.showMap; if (G.showMap) mapImage(true); A.sfx("menuMove"); return; }
      if (I.hit("pause")) { this.pause(); return; }
      if (G.cheat && I.hit("boss") && !(G.gameOverT > 0)) { A.sfx(G.toBoss() ? "portal" : "deny"); return; }
      if (G.cheat && I.hit("skip") && !(G.gameOverT > 0)) { A.sfx("portal"); this.finishStage(); return; }
      if (G.phase === "clear" && G.phaseT > 3 && (I.hit("confirm") || I.hit("fire") || I.hit("jump") || I.mouse.clicked)) this.finishStage();
    },
    finishStage() {
      if (this.done) return;
      this.done = true;
      const run = G.run;
      if (run.stage >= G.STAGES.length - 1) setState("victory");
      else setState("play", { stage: run.stage + 1 });
    },
    update(dt) {
      XA.Main.setCursor(this.paused);
      if (this.paused) return;
      this.t += dt;
      if (G.showMap) return; // the game waits while the map is open
      G.update(dt);
      if (G.phase === "clear" && G.phaseT > 10) this.finishStage();
    },
    draw(ctx) {
      G.draw(ctx);
      drawHUD(ctx);
      drawPhaseOverlay(ctx);
      if (G.showMap && !this.paused) drawMap(ctx, this.t);
      if (G.mouseMode && !this.paused && !G.showMap && G.player.dead <= 0) {
        const m = I.mouse, x = Math.round(m.x), y = Math.round(m.y);
        for (const [c, o] of [["#000000", 2], ["#ffe080", 0]]) { ctx.fillStyle = c; ctx.fillRect(x - 16 + o, y - 1 + o, 10, 2); ctx.fillRect(x + 6 + o, y - 1 + o, 10, 2); ctx.fillRect(x - 1 + o, y - 16 + o, 2, 10); ctx.fillRect(x - 1 + o, y + 6 + o, 2, 10); }
      }
      if (this.paused) { dim(ctx, 0.7); big(ctx, "PAUSED", W / 2, 240, 56); menuDraw(ctx, this.pauseMenu, performance.now() / 1000); }
    },
  };

  /* ---------- Map: what has been seen so far; the goal is always marked ---------- */
  const map = { c: document.createElement("canvas"), s: 4 };
  function mapImage() {
    const lv = G.lv, s = (map.s = Math.max(2, Math.floor(Math.min((W - 120) / lv.w, (H - 170) / lv.h)))), c = map.c, mw = Math.ceil(lv.w / 4);
    c.width = lv.w * s; c.height = lv.h * s;
    const g = c.getContext("2d"), P = XA.Phys, wc = ["#a8683c", "#7a5ad0", "#6a9a3a", "#98a0ac", "#4a80d0", "#40a0b0"][lv.stage.world], wd = ["#4a2a1c", "#33265e", "#2c401c", "#3e444c", "#1e3560", "#184858"][lv.stage.world];
    for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) {
      if (!lv.seen[(y >> 2) * mw + (x >> 2)]) continue;
      const id = lv.tiles[y * lv.w + x], open = (a, b) => a >= 0 && b >= 0 && a < lv.w && b < lv.h && !P.solid(lv.tiles[b * lv.w + a]);
      let col = "#0e1220";
      if (id === TL.GATE) col = "#ff5030"; else if (id === TL.PRIZE) col = "#ffd040"; else if (id === TL.CRACK) col = "#c8a878";
      else if (P.solid(id)) col = open(x - 1, y) || open(x + 1, y) || open(x, y - 1) || open(x, y + 1) ? wc : wd;
      else if (P.ONEWAY[id] === 1) col = "#d8d8c0"; else if (id === TL.LIQ || id === TL.LIQTOP) col = "#d04a20"; else if (id === TL.SPIKE) col = "#e0e0f0";
      g.fillStyle = col; g.fillRect(x * s, y * s, s, s);
    }
  }
  function drawMap(ctx, t) {
    const lv = G.lv, s = map.s, k = s / T, ox = Math.round((W - lv.w * s) / 2), oy = Math.round(84 + (H - 154 - lv.h * s) / 2), on = Math.floor(performance.now() / 250) % 2;
    dim(ctx, 0.78); big(ctx, lv.stage.name.toUpperCase(), W / 2, 44, 32);
    panel(ctx, ox - 8, oy - 8, lv.w * s + 16, lv.h * s + 16, 0.9);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(map.c, ox, oy);
    const seen = (x, y) => lv.seen[Math.floor(y / T / 4) * Math.ceil(lv.w / 4) + Math.floor(x / T / 4)], dot = (x, y, r, col) => { const X = Math.round(ox + x * k), Y = Math.round(oy + y * k); ctx.fillStyle = "#000"; ctx.fillRect(X - r - 2, Y - r - 2, r * 2 + 4, r * 2 + 4); ctx.fillStyle = col; ctx.fillRect(X - r, Y - r, r * 2, r * 2); };
    for (const m of G.movers) if (seen(m.x + 60, m.yy)) { ctx.fillStyle = "#ffc060"; ctx.fillRect(ox + m.x * k, oy + m.yy * k, m.w * k, Math.max(2, s / 2)); }
    for (const c of G.checkpoints) if (seen(c.x, c.y - 20)) dot(c.x, c.y - 40, 3, c.on ? "#50ff80" : "#a06020");
    for (const w of lv.switches) if (!w.on) dot(w.x, w.y, 4, on ? "#ff3020" : "#ffb0a0");
    dot(lv.goal.x, lv.goal.y - 50, 5, on ? "#60f0ff" : "#ffffff");
    dot(G.player.x, G.player.y - 35, 5, on ? "#ffffff" : "#ff9020");
    [["#ff9020", "YOU"], ["#60f0ff", lv.exit ? "EXIT" : "BOSS"], ["#50ff80", "CHECKPOINT"], ["#ff3020", "SWITCH"], ["#ffc060", "LIFT"]].forEach(([c, n], i) => { const x = 150 + i * 220; ctx.fillStyle = c; ctx.fillRect(x, H - 34, 12, 12); txt(ctx, n, x + 22, H - 27, 16, "#d0d8e8", "left"); });
  }

  /* ---------- Head-up display ---------- */
  const WCOL = { spread: "#ff7a50", laser: "#50c8ff", bounce: "#60ff70", flame: "#ffb840", homing: "#d880ff" };
  function segs(ctx, x, y, n, f, w, h, col, dark = "#1a1e2c") { for (let i = 0; i < n; i++) { const on = i < Math.ceil(f * n - 0.001); ctx.fillStyle = on ? col : dark; ctx.fillRect(x + i * (w + 2), y, w, h); if (on) { ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.fillRect(x + i * (w + 2), y, w, 2); } } }
  function drawHUD(ctx) {
    const run = G.run, p = G.player, f = run.energy / G.MAX_E;
    panel(ctx, 12, 10, 330, 74, 0.62);
    txt(ctx, U.fmt(run.score).padStart(9), 170, 30, 16, "#ffffff"); txt(ctx, "1UP", 26, 30, 16, "#ffb050", "left");
    icon(ctx, "it_health", 40, 60, 1); segs(ctx, 60, 52, 20, f, 8, 16, f > 0.5 ? "#40e070" : f > 0.25 ? "#ffc830" : Math.floor(G.t * 6) % 2 ? "#ff3020" : "#ff8060");
    icon(ctx, "it_life", 284, 60, 1); txt(ctx, "x" + run.lives, 300, 61, 16, "#ffffff", "left");
    const tm = Math.max(0, Math.ceil(G.time)), low = tm < 30 && Math.floor(G.t * 4) % 2;
    panel(ctx, W / 2 - 62, 10, 124, 46, 0.62); txt(ctx, "TIME", W / 2, 22, 8, "#ffb050"); txt(ctx, String(tm).padStart(3, "0"), W / 2, 41, 24, low ? "#ff4030" : "#ffffff");
    panel(ctx, W - 322, 10, 310, 46, 0.62);
    icon(ctx, "it_diamond", W - 296, 33, 1.5); txt(ctx, String(run.diamonds % 100).padStart(2, "0"), W - 276, 34, 16, "#a0f4ff", "left");
    icon(ctx, "it_line", W - 204, 33, 1); txt(ctx, "x" + run.lines, W - 182, 34, 16, "#ffffff", "left");
    icon(ctx, "it_gyro", W - 104, 33, 1); txt(ctx, "x" + run.gyros, W - 82, 34, 16, "#ffffff", "left");
    panel(ctx, 12, H - 58, 330, 46, 0.62);
    icon(ctx, "it_w_" + run.weapon, 38, H - 35, 1.25); txt(ctx, G.WEAPONS[run.weapon].toUpperCase(), 64, H - 34, 16, WCOL[run.weapon], "left"); segs(ctx, 256, H - 44, 4, run.power / 4, 16, 18, "#ffb040");
    if (p.gyro > 0) { txt(ctx, "GYRO", 360, H - 26, 16, "#c0e0ff", "left"); segs(ctx, 432, H - 34, 16, p.gyro / 8, 6, 14, "#90d0ff"); }
    if (p.shield > 0) { txt(ctx, "SHIELD", 360, H - 50, 16, "#a0b8ff", "left"); segs(ctx, 464, H - 58, 14, p.shield / 12, 6, 14, "#80a0ff"); }
    if (G.lv.jet && !G.arena) segs(ctx, W - 322, 64, 31, G.progress(), 8, 6, "#ff9a30");
    else if (!G.arena) txt(ctx, (I.lastDevice === "pad" ? "BACK" : "TAB") + ": MAP", W - 16, H - 22, 8, "#a8b0c0", "right");
    const b = G.boss;
    if (b && b.entered && !b.dead) {
      txt(ctx, b.name, W / 2, 76, 16, "#ff9070"); panel(ctx, W / 2 - 253, 90, 506, 20, 0.7); segs(ctx, W / 2 - 249, 94, 50, b.hp / b.maxHp, 8, 12, "#ff4028", "#2a1014");
      const vt = b.vulnText ? b.vulnText() : ""; if (vt) txt(ctx, vt.toUpperCase(), W / 2, 124, 8, "#a0e8ff");
    }
    if (G.cheat) { ctx.fillStyle = "#ffd040"; ctx.fillRect(W - 8, H - 8, 6, 6); }
  }

  function drawPhaseOverlay(ctx) {
    const t = G.phaseT;
    if (G.msg && G.phase !== "clear") txt(ctx, G.msg.s, W / 2, 160, 24, Math.floor(G.msg.t * 6) % 2 ? "#ffffff" : "#80ff90");
    if (G.phase === "intro" || (G.phase === "play" && G.t < 3.6)) {
      const tt = G.t, a = tt > 3 ? Math.max(0, (3.6 - tt) / 0.6) : 1, x = (Math.max(0, 0.35 - tt) / 0.35) * W, st = G.lv.stage;
      ctx.globalAlpha = a; ctx.fillStyle = "rgba(4,5,14,0.72)"; ctx.fillRect(0, H / 2 - 128, W, 166); ctx.fillStyle = "#ff9a30"; ctx.fillRect(0, H / 2 - 128, W, 2); ctx.fillRect(0, H / 2 + 36, W, 2);
      txt(ctx, `STAGE ${G.run.stage + 1}`, W / 2 - x, H / 2 - 100, 24, "#ffb050");
      big(ctx, st.name.toUpperCase(), W / 2 + x, H / 2 - 50, 56);
      txt(ctx, st.sub.toUpperCase().replace("–", "-"), W / 2, H / 2 + 10, 16, "#e0e6f4");
      ctx.globalAlpha = 1;
    } else if (G.phase === "warning") {
      const on = Math.floor(t * 5) % 2;
      ctx.fillStyle = on ? "rgba(255,0,0,0.14)" : "rgba(0,0,0,0.1)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(20,0,0,0.75)"; ctx.fillRect(0, H / 2 - 74, W, 144);
      for (const y of [H / 2 - 74, H / 2 + 58]) for (let x = -40; x < W + 40; x += 40) { ctx.fillStyle = "#ffc020"; ctx.fillRect(x + ((t * 60) % 40), y, 20, 12); ctx.fillStyle = "#181008"; ctx.fillRect(x + 20 + ((t * 60) % 40), y, 20, 12); }
      big(ctx, "WARNING", W / 2, H / 2 - 20, 64, true);
      txt(ctx, G.boss ? G.boss.name + " APPROACHING" : "", W / 2, H / 2 + 36, 16, "#ffd0c0");
    } else if (G.phase === "clear" && t > 1.4) {
      const cb = G.clearBonus || {}, x = (Math.max(0, 1.7 - t) / 0.3) * W;
      ctx.save(); ctx.translate(x, 0);
      panel(ctx, W / 2 - 320, H / 2 - 160, 640, 320, 0.88);
      big(ctx, "STAGE CLEAR", W / 2, H / 2 - 104, 48);
      const rows = [["TIME BONUS", G.run.cheated ? 0 : cb.time || 0], ["BOSS BONUS", G.run.cheated ? 0 : cb.boss || 0], ["ENEMIES DESTROYED", `${Math.round((cb.ratio || 0) * 100)}%`], ["DIAMONDS", G.run.diamonds]];
      rows.forEach(([k, v], i) => { if (t < 1.9 + i * 0.25) return; txt(ctx, k, W / 2 - 280, H / 2 - 36 + i * 38, 16, "#c0c8d8", "left"); txt(ctx, typeof v === "number" ? U.fmt(v) : v, W / 2 + 280, H / 2 - 36 + i * 38, 16, "#fff0a0", "right"); });
      if (t > 3 && Math.floor(t * 2) % 2) txt(ctx, "PRESS FIRE", W / 2, H / 2 + 132, 16, "#ffb050");
      ctx.restore();
    }
    if (G.gameOverT > 0) big(ctx, "GAME OVER", W / 2, H / 2, 72, true);
    else if (G.player && G.player.dead > 0 && G.run.lives >= 0 && G.player.dead < 1.8) txt(ctx, `LIVES LEFT ${G.run.lives}`, W / 2, H / 2, 24, "#ffffff");
  }

  /* ---------- Game over ---------- */
  function afterGame() {
    const run = G.run, rank = run.cheated ? -1 : HS.rank(run.score);
    if (rank >= 0) setState("nameentry"); else setState("highscores");
  }
  States.gameover = {
    t: 0,
    enter() { this.t = 0; A.jingle("gameover"); XA.Main.setCursor(true); },
    input() { if (this.t > 1.2 && (I.hit("confirm") || I.mouse.clicked || I.hit("back") || I.hit("fire"))) afterGame(); },
    update(dt) { this.t += dt; G.t += dt; Fx.update(dt); if (this.t > 9) afterGame(); },
    draw(ctx) {
      G.draw(ctx); dim(ctx, Math.min(0.78, this.t * 0.5));
      big(ctx, "GAME OVER", W / 2, H / 2 - 80, 80, true);
      txt(ctx, "FINAL SCORE", W / 2, H / 2 + 16, 16, "#ffb050"); txt(ctx, U.fmt(G.run.score), W / 2, H / 2 + 60, 40, "#fff0a0");
      txt(ctx, `STAGE ${G.run.stage + 1}: ${G.lv.stage.name.toUpperCase()}`, W / 2, H / 2 + 116, 16, "#d0d8e8");
      txt(ctx, "CONTINUE ANY TIME FROM THE TITLE MENU", W / 2, H / 2 + 150, 16, "#a0a8b8");
    },
  };

  /* ---------- Ending: two pictures, then the result ---------- */
  const END = [
    ["end1", 11, "The Overmind falls silent. One after the other the lights of the machine world go out, and chains of fire run through its iron shell. The suit has just enough power left to reach the moon."],
    ["end2", 12, "Weeks later the first rain falls on the freed planet. Where the foundries stood, rivers find their way back. Somebody takes a rest on the skull of the last machine - and keeps the gun within reach."],
  ];
  States.victory = {
    t: 0, page: 0, bonus: 0,
    enter() {
      this.t = 0; this.page = 0;
      const run = G.run;
      run.stage = G.STAGES.length; // all stages done (shown as "ALL")
      this.bonus = run.cheated ? 0 : (run.lives + 1) * 25000;
      if (this.bonus) G.addScore(this.bonus);
      XA.Main.setCursor(true); Fx.clear(); Fx.shake = 0;
      A.playSong("ending"); A.say("Mission complete. The machine is destroyed.", { force: true });
    },
    next() { if (this.page < 2) { this.page++; this.t = 0; } else afterGame(); },
    input() { if (this.t > 1.2 && (I.hit("confirm") || I.mouse.clicked || I.hit("fire"))) this.next(); },
    update(dt) {
      this.t += dt;
      if (this.page < 2 && this.t > END[this.page][1] + 6) this.next();
      if (this.page === 0 && Math.random() < dt * 2.5) A.sfx(Math.random() < 0.3 ? "boomBig" : "boom");
    },
    draw(ctx) {
      const t = this.t;
      if (this.page < 2) {
        const e = END[this.page]; art(ctx, e[0]);
        if (this.page === 0) { const k = Math.floor(t * 9) % 15; Fx.flash = 0; for (let i = 0; i < 4; i++) { const q = (k + i * 4) % 15, h = Math.floor((t * 9 + i * 4) / 15) * 7 + i * 13; icon(ctx, "boom" + q, 200 + (h * 53) % 420, 130 + (h * 37) % 380, 3); } }
        ctx.fillStyle = "rgba(4,5,14,0.72)"; ctx.fillRect(0, H - 172, W, 172); ctx.fillStyle = "#ff9a30"; ctx.fillRect(0, H - 172, W, 2);
        wrap(ctx, e[2].slice(0, Math.floor(t * 34)), 80, H - 138, W - 160, 32, 16);
        if (t < 0.8) dim(ctx, 1 - t / 0.8);
        return;
      }
      art(ctx, "end2", 0.55); big(ctx, "MISSION COMPLETE", W / 2, 150, 64);
      panel(ctx, W / 2 - 320, 260, 640, 220, 0.85);
      txt(ctx, "LIVES BONUS", W / 2 - 280, 304, 16, "#c0c8d8", "left"); txt(ctx, U.fmt(this.bonus), W / 2 + 280, 304, 16, "#fff0a0", "right");
      txt(ctx, "FINAL SCORE", W / 2, 366, 16, "#ffb050"); txt(ctx, U.fmt(G.run.score), W / 2, 420, 48, "#fff0a0");
      if (t > 1.2 && Math.floor(t * 2) % 2) txt(ctx, "PRESS FIRE", W / 2, 560, 16, "#ffffff");
    },
  };

  /* ---------- Name entry (optional) ---------- */
  const KEYS = ["ABCDEFGHIJ", "KLMNOPQRST", "UVWXYZ0123", "456789.-! "];
  States.nameentry = {
    t: 0, name: "", sel: 0, rank: 0,
    enter() {
      this.t = 0; this.name = Store.get("lastName", ""); this.sel = 0;
      this.rank = HS.rank(G.run.score);
      A.playSong("title");
      XA.Main.setCursor(true);
    },
    cells() {
      const out = [];
      KEYS.forEach((row, r) => [...row].forEach((ch, c) => out.push({ ch, x: W / 2 - 330 + c * 66, y: 330 + r * 62, w: 58, h: 52 })));
      out.push({ ch: "DEL", x: W / 2 - 330, y: 330 + 4 * 62, w: 190, h: 52 });
      out.push({ ch: "SAVE", x: W / 2 - 124, y: 330 + 4 * 62, w: 250, h: 52 });
      out.push({ ch: "SKIP", x: W / 2 + 142, y: 330 + 4 * 62, w: 190, h: 52 });
      return out;
    },
    press(ch) {
      if (ch === "DEL") { this.name = this.name.slice(0, -1); A.sfx("menuBack"); }
      else if (ch === "SAVE") this.save();
      else if (ch === "SKIP") { A.sfx("menuBack"); setState("highscores"); }
      else if (this.name.length < 10) { this.name += ch; A.sfx("menuMove"); }
    },
    save() {
      const name = this.name.trim() || "PLAYER";
      Store.set("lastName", name);
      const pos = HS.add(name, G.run.score, G.run.stage + 1);
      A.sfx("extra");
      setState("highscores", { mark: pos });
    },
    input() {
      for (const ch of I.typed) { const c = ch.toUpperCase(); if (/^[A-Z0-9 .\-!ÄÖÜ]$/.test(c) && this.name.length < 10) { this.name += c; A.sfx("menuMove"); } }
      if (I.pressed.has("Backspace")) { this.name = this.name.slice(0, -1); A.sfx("menuBack"); }
      if (I.pressed.has("Enter") || I.pressed.has("NumpadEnter")) { this.save(); return; }
      if (I.pressed.has("Escape")) { A.sfx("menuBack"); setState("highscores"); return; }
      const cells = this.cells();
      // navigation with gamepad (and arrow keys)
      let s = this.sel;
      const rowOf = (i) => (i >= 40 ? 4 : Math.floor(i / 10)), colOf = (i) => (i >= 40 ? i - 40 : i % 10);
      const nav = (d) => I.rep.has("Arrow" + d[0].toUpperCase() + d.slice(1)) || I.pad.dir.has(d) || I.pad.pressed.has({ up: 12, down: 13, left: 14, right: 15 }[d]);
      if (nav("right")) s = s >= 40 ? 40 + ((s - 40 + 1) % 3) : rowOf(s) * 10 + ((colOf(s) + 1) % 10);
      if (nav("left")) s = s >= 40 ? 40 + ((s - 40 + 2) % 3) : rowOf(s) * 10 + ((colOf(s) + 9) % 10);
      if (nav("down")) s = s >= 40 ? Math.min(9, (s - 40) * 4) : s >= 30 ? 40 + Math.min(2, Math.floor(colOf(s) / 3.4)) : s + 10;
      if (nav("up")) s = s >= 40 ? 30 + (s - 40) * 4 : s < 10 ? 40 + Math.min(2, Math.floor(s / 3.4)) : s - 10;
      if (s !== this.sel) { this.sel = s; A.sfx("menuMove"); }
      const m = I.mouse;
      let hi = -1;
      cells.forEach((c, i) => { if (inRect(m, c.x, c.y, c.w, c.h)) hi = i; });
      if (m.moved && hi >= 0) this.sel = hi;
      if (I.pad.pressed.has(0) || (m.clicked && hi >= 0)) this.press(cells[this.sel].ch);
      if (I.pad.pressed.has(1)) this.press("DEL");
      if (I.pad.pressed.has(9)) this.save();
    },
    update(dt) { this.t += dt; },
    draw(ctx) {
      art(ctx, "title", 0.78);
      big(ctx, "NEW HIGHSCORE", W / 2, 78, 40);
      txt(ctx, `RANK ${this.rank + 1} WITH ${U.fmt(G.run.score)} POINTS`, W / 2, 136, 16, "#fff7b0");
      txt(ctx, "ENTER YOUR NAME OR SKIP IT", W / 2, 172, 16, "#c0c8d8");
      panel(ctx, W / 2 - 260, 210, 520, 80);
      const cur = Math.floor(this.t * 2.5) % 2 ? "_" : " ";
      txt(ctx, (this.name + (this.name.length < 10 ? cur : "")).padEnd(10), W / 2, 252, 32, "#ffffff");
      this.cells().forEach((c, i) => {
        const sel = i === this.sel;
        ctx.fillStyle = sel ? "#c85a18" : c.ch.length > 1 ? "#4a2a14" : "#14161f"; ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.fillStyle = sel ? "#ffd8a0" : "#4a5468"; ctx.fillRect(c.x, c.y, c.w, 2); ctx.fillRect(c.x, c.y, 2, c.h);
        txt(ctx, c.ch === " " ? "_" : c.ch, c.x + c.w / 2, c.y + c.h / 2 + 1, c.ch.length > 1 ? 16 : 24, "#ffffff");
      });
      txt(ctx, "KEYBOARD: TYPE, ENTER SAVES, ESC SKIPS   PAD: A TYPES, B DELETES, START SAVES", W / 2, H - 26, 12, "#a0a8b8");
    },
  };
})(window.XA);
