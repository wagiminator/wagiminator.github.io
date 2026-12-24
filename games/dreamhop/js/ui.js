/* DREAMHOP: screens - loading, title, story, world map, play with HUD and pause, results, ending, highscores, name entry */
"use strict";

(function (XA) {
  const { U, Gfx, G, Store } = XA, A = XA.Audio, I = XA.Input, As = XA.Assets, C = XA.Core, L = XA.Levels, W = U.W, H = U.H, TAU = U.TAU;
  const States = (XA.States = {}); let go = null; XA.UI = { bind(fn) { go = fn; } };
  const N = L.DEFS.length, big = Gfx.text, clamp = U.clamp;
  const BODY = 'Fredoka, "Trebuchet MS", Arial, sans-serif';
  function txt(g, s, x, y, size, col = "#ffffff", align = "center", shadow = true) { g.font = `600 ${size}px ${BODY}`; g.textAlign = align; g.textBaseline = "middle"; if (shadow) { g.lineJoin = "round"; g.strokeStyle = "rgba(50,16,80,0.85)"; g.lineWidth = Math.max(3, size * 0.17); g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
  function panel(g, x, y, w, h, a = 0.82) { g.fillStyle = `rgba(46,20,92,${a})`; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); g.strokeStyle = "#ffcdf0"; g.lineWidth = 4; g.stroke(); g.save(); g.setLineDash([12, 9]); g.strokeStyle = "rgba(255,205,240,0.45)"; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x + 9, y + 9, w - 18, h - 18, 19); g.stroke(); g.restore(); }
  function wrap(g, s, x, y, w, lh, size, col, align = "center", n = 1e9) { g.font = `600 ${size}px ${BODY}`; let line = "", yy = y; for (const q of s.split(" ")) { const t = line ? line + " " + q : q; if (g.measureText(t).width > w && line) { txt(g, line.slice(0, Math.max(0, n)), x, yy, size, col, align); n -= line.length + 1; line = q; yy += lh; } else line = t; } txt(g, line.slice(0, Math.max(0, n)), x, yy, size, col, align); return yy + lh; }
  const inRect = (m, x, y, w, h) => m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
  const dim = (g, a) => { g.fillStyle = `rgba(28,8,56,${a})`; g.fillRect(0, 0, W, H); };
  const picture = (g, n, z = 1, ox = 0, oy = 0) => { const im = As.img[n]; if (!im) { g.fillStyle = "#2a1450"; g.fillRect(0, 0, W, H); return false; } g.drawImage(im, (W - W * z) / 2 + ox, (H - H * z) / 2 + oy, W * z, H * z); return true; };
  const click = () => I.hit("confirm") || I.hit("jump") || I.mouse.clicked;

  /* ---------- Transition: an iris that closes and opens ---------- */
  XA.UI.soundOff = (g) => txt(g, "SOUND OFF · M turns it on", W - 16, H - 18, 18, "#fff6b0", "right");
  const iris = (XA.UI.iris = { t: 1, dir: 1, x: W / 2, y: H / 2, cb: null });
  const change = (state, arg, x = W / 2, y = H / 2) => { if (iris.cb) return; iris.dir = -1; iris.x = x; iris.y = y; iris.cb = () => go(state, arg); };
  XA.UI.iris.update = (dt) => { iris.t = clamp(iris.t + iris.dir * dt * 2.6, 0, 1); if (iris.t <= 0 && iris.cb) { const f = iris.cb; iris.cb = null; f(); iris.dir = iris.hold ? 0 : 1; if (!iris.hold) { iris.x = W / 2; iris.y = H / 2; } } };
  XA.UI.iris.draw = (g) => { if (iris.t >= 1) return; const r = Math.pow(iris.t, 1.4) * 800; g.fillStyle = "#1c0838"; g.beginPath(); g.rect(-60, -60, W + 120, H + 120); if (r > 1) { for (let i = 0; i <= 40; i++) { const a = -(i / 40) * TAU, q = r * (1 + 0.07 * Math.cos(a * 5 + iris.t * 4)); g[i ? "lineTo" : "moveTo"](iris.x + Math.cos(a) * q, iris.y + Math.sin(a) * q); } } g.fill("evenodd"); };

  /* ---------- Menus ---------- */
  const makeMenu = (items, x, y, w = 420, h = 58, gap = 10) => ({ items, sel: 0, x, y, w, h, gap });
  const shown = (m) => m.items.filter((i) => !i.when || i.when());
  const at = (m) => { const L0 = shown(m); for (let i = 0; i < L0.length; i++) if (inRect(I.mouse, m.x - m.w / 2, m.y + i * (m.h + m.gap), m.w, m.h)) return i; return -1; };
  function menuInput(m) {
    const L0 = shown(m), n = L0.length; m.sel = Math.min(m.sel, n - 1);
    if (I.hit("up")) { m.sel = (m.sel + n - 1) % n; A.sfx("move"); } if (I.hit("down")) { m.sel = (m.sel + 1) % n; A.sfx("move"); }
    const hi = at(m); if (I.mouse.moved && hi >= 0 && hi !== m.sel) { m.sel = hi; A.sfx("move"); }
    const it = L0[m.sel]; if (it.adjust) { if (I.hit("left")) it.adjust(-1); if (I.hit("right")) it.adjust(1); }
    if (I.hit("confirm") || (I.mouse.clicked && hi === m.sel && hi >= 0)) { if (it.action) { A.sfx("ok"); it.action(); } else if (it.adjust) it.adjust(1, true); }
  }
  function menuDraw(g, m, t) {
    shown(m).forEach((it, i) => {
      const sel = i === m.sel, s = sel ? 1.05 + 0.02 * Math.sin(t * 6) : 1, y = m.y + i * (m.h + m.gap), w = m.w * s, h = m.h * s, x = m.x - w / 2, yy = y - (h - m.h) / 2;
      const l = g.createLinearGradient(0, yy, 0, yy + h); l.addColorStop(0, sel ? "#ff9ad8" : "rgba(130,90,220,0.88)"); l.addColorStop(1, sel ? "#f0489c" : "rgba(76,40,160,0.88)"); g.fillStyle = l; g.strokeStyle = sel ? "#ffffff" : "#d8b8ff"; g.lineWidth = sel ? 5 : 3; g.beginPath(); g.roundRect(x, yy, w, h, h / 2.2); g.fill(); g.stroke();
      big(g, typeof it.label === "function" ? it.label() : it.label, m.x, y + m.h / 2 + 1, sel ? 31 : 27, sel ? "#fff8c8" : "#ffffff"); if (sel) { Gfx.spr(g, "q_star", x + 2, y + m.h / 2, { s: 0.95, rot: Math.sin(t * 4) * 0.3 }); Gfx.spr(g, "q_star", x + w - 2, y + m.h / 2, { s: 0.95, rot: -Math.sin(t * 4) * 0.3 }); }
    });
  }

  /* ---------- Highscores ---------- */
  const DEFAULT_HS = [["SNOOZY", 400000], ["PILLOW", 320000], ["DOZE", 250000], ["NAPPER", 190000], ["DREAMY", 140000], ["YAWN", 100000], ["SLUMBER", 70000], ["SNORE", 45000], ["SIESTA", 25000], ["NIGHTY", 10000]].map(([name, score], i) => ({ name, score, stage: ["5-3", "5-3", "5-1", "4-2", "3-3", "3-1", "2-3", "2-1", "1-3", "1-2"][i] }));
  const HS = (XA.HS = {
    list() { const l = Store.get("scores2", null); return Array.isArray(l) && l.length ? l : DEFAULT_HS.slice(); },
    rank(score) { if (score <= 0) return -1; const l = HS.list(); let i = 0; while (i < l.length && l[i].score >= score) i++; return i < 10 ? i : -1; },
    add(name, score, stage) { const l = HS.list(), e = { name, score, stage }; l.push(e); l.sort((a, b) => b.score - a.score); const o = l.slice(0, 10); Store.set("scores2", o); return o.indexOf(e); },
  });
  const label = (n) => `${Math.floor(n / 3) + 1}-${(n % 3) + 1}`;
  const reached = () => clamp(Store.get("reached", 0), 0, N - 1), reach = (n) => { if (!G.run.cheated && n > reached()) Store.set("reached", Math.min(n, N - 1)); };
  // the cape and the wand are kept with the progress, so that CONTINUE does not take them away (cheated runs keep nothing)
  const gear = () => clamp(Store.get("power", 0), 0, 2), keepGear = () => { if (!G.run.cheated && G.run.power !== gear()) Store.set("power", G.run.power); };
  const starsOf = (n) => (Store.get("stars", {}) || {})[n] || 0, bits = (m) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
  function keepStars(n, m) { const s = Store.get("stars", {}) || {}; s[n] = (s[n] || 0) | m; Store.set("stars", s); }

  /* ---------- Loading and title ---------- */
  function floaters(g, t) { for (let i = 0; i < 26; i++) { const x = ((U.hash(i, 2) * W + t * (12 + 20 * U.hash(i, 5))) % (W + 60)) - 30, y = U.hash(i, 3) * H + Math.sin(t + i) * 18; Gfx.glow(g, x, y, 9 + 8 * Math.sin(t * 2 + i * 1.7), "rgba(255,240,170,1)", 0.6); } }
  function logo(g, x, y, w, t) { const im = As.img.logo; if (!im) return; const h = (w * im.height) / im.width, b = Math.sin(t * 2) * 0.012; g.save(); g.translate(x, y + Math.sin(t * 1.6) * 6); g.rotate(Math.sin(t * 1.1) * 0.012); g.scale(1 + b, 1 - b); Gfx.glow(g, 0, 0, w * 0.52, "rgba(255,190,240,1)", 0.35); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
  function titleBack(g, t) { picture(g, "title", 1.035, Math.sin(t * 0.25) * 16, Math.cos(t * 0.31) * 9); floaters(g, t); }
  States.boot = {
    t: 0, enter() { this.t = 0; As.start(); }, input() { if (As.ready && this.t > 0.3 && (I.pressed.size || I.mouse.clicked || I.pad.pressed.size)) { A.init(); go("title"); } }, update(dt) { this.t += dt; },
    draw(g) {
      if (As.img.title) titleBack(g, this.t); else { g.fillStyle = "#2a1450"; g.fillRect(0, 0, W, H); }
      if (As.ready) { logo(g, W / 2, 158, 620, this.t); if (Math.floor(this.t * 1.8) % 2 === 0) big(g, "PRESS ANY KEY", W / 2, H - 74, 40, "#fff6b0"); } else { const f = As.total ? As.done / As.total : 0; big(g, "FLUFFING UP THE PILLOWS...", W / 2, H - 116, 30); g.fillStyle = "rgba(46,20,92,0.85)"; g.beginPath(); g.roundRect(W / 2 - 220, H - 84, 440, 30, 15); g.fill(); g.fillStyle = "#ff7ac0"; g.beginPath(); g.roundRect(W / 2 - 214, H - 78, Math.max(18, 428 * f), 18, 9); g.fill(); }
    },
  };
  States.title = {
    t: 0, idle: 0,
    menu: makeMenu([
      { label: "CONTINUE", when: () => reached() > 0, action: () => { G.newGame(reached()); G.run.power = gear(); change("map"); } }, { label: "NEW DREAM", action: () => { G.newGame(0); change("story", { k: "in", next: () => change("map") }); } },
      { label: "HIGHSCORES", action: () => go("highscores") }, { label: "OPTIONS", action: () => go("options", "title") }, { label: "CONTROLS", action: () => go("controls") },
    ], W - 262, 322, 380, 56, 10),
    enter() { this.t = 0; this.idle = 0; this.menu.sel = 0; A.setDuck(false); A.ambient(null, 0); A.playSong("title"); XA.Main.setCursor(true); for (const n of ["map", "st1", "st2", "st3", "st4"]) As.load(n); As.group(1); },
    input() { if (I.pressed.size || I.mouse.moved || I.pad.pressed.size || I.pad.dir.size) this.idle = 0; menuInput(this.menu); }, update(dt) { this.t += dt; this.idle += dt; if (this.idle > 32) go("highscores", { attract: true }); },
    draw(g) { titleBack(g, this.t); logo(g, W / 2, 158, 620, this.t); menuDraw(g, this.menu, this.t); txt(g, "An homage to the great jump-and-runs of the 8- and 16-bit years", 20, H - 44, 17, "#ffffff", "left"); txt(g, "CC BY-SA 3.0 wagiminator.github.io", 20, H - 20, 14, "#ffe8fa", "left"); },
  };

  /* ---------- Options and controls ---------- */
  const pct = (v) => "●".repeat(Math.round(v * 10)) + "○".repeat(10 - Math.round(v * 10));
  function backdrop(g, from, t) { if (from === "play") { G.render(g); dim(g, 0.62); } else { titleBack(g, t); dim(g, 0.45); } }
  States.options = {
    t: 0, from: "title",
    menu: makeMenu([
      { label: () => "MUSIC  " + pct(A.musicVol), adjust: (d, w) => { let v = Math.round((A.musicVol + d * 0.1) * 10) / 10; if (w && v > 1) v = 0; A.setMusicVol(clamp(v, 0, 1)); A.sfx("move"); } },
      { label: () => "SOUND  " + pct(A.sfxVol), adjust: (d, w) => { let v = Math.round((A.sfxVol + d * 0.1) * 10) / 10; if (w && v > 1) v = 0; A.setSfxVol(clamp(v, 0, 1)); A.sfx("gem"); } },
      { label: () => "SCANLINES  " + (XA.Main.scanlines ? "ON" : "OFF"), adjust: () => { XA.Main.scanlines = !XA.Main.scanlines; Store.set("scanlines", XA.Main.scanlines); A.sfx("ok"); } },
      { label: () => "FULLSCREEN  " + (document.fullscreenElement ? "ON" : "OFF"), action: () => XA.Main.toggleFullscreen() },
      { label: "BACK", action: () => States.options.leave() },
    ], W / 2, 210, 640, 64, 14),
    enter(b) { this.t = 0; this.from = b || "title"; this.menu.sel = 0; XA.Main.setCursor(true); }, leave() { if (this.from === "play") go("play", { resume: true }); else go(this.from); },
    input() { if (I.hit("back")) { A.sfx("back"); this.leave(); return; } menuInput(this.menu); }, update(dt) { this.t += dt; },
    draw(g) { backdrop(g, this.from, this.t); big(g, "OPTIONS", W / 2, 116, 66, "#fff06a"); menuDraw(g, this.menu, this.t); txt(g, "◄ ► to change · F fullscreen · M mute", W / 2, H - 46, 22); },
  };
  States.controls = {
    t: 0, enter() { this.t = 0; }, input() { if (I.hit("back") || click()) { A.sfx("back"); go("title"); } }, update(dt) { this.t += dt; },
    draw(g) {
      titleBack(g, this.t); dim(g, 0.5); big(g, "CONTROLS", W / 2, 50, 50, "#fff06a");
      const cols = [["KEYBOARD", [["Walk / swim / climb", "Arrow keys / WASD"], ["Jump (hold = higher)", "Space / ↑ / W / Y"], ["Pillow bomb (in the air)", "↓ / S"], ["Shoot stars", "X / K / C / Shift"], ["Burrow · door", "↓ · ↑"], ["Pause · fullscreen · mute", "P / Esc · F · M"]]], ["GAMEPAD", [["Walk / swim / climb", "Stick / D-pad"], ["Jump (hold = higher)", "A / Y"], ["Pillow bomb (in the air)", "down"], ["Shoot stars", "B / X / RB / RT"], ["Burrow · door", "down · up"], ["Pause", "START"]]], ["MOUSE", [["Walk", "point left or right of Lulu"], ["Jump (hold = higher)", "left button"], ["Shoot stars", "right button"], ["Swim / fly", "follows the pointer"]]]];
      cols.forEach(([h, rows], c) => { const x = 30 + c * 410; panel(g, x, 88, 400, 384); big(g, h, x + 200, 124, 27, "#9af0ff"); rows.forEach(([a, b], i) => { txt(g, a, x + 26, 164 + i * 51, 17, "#ffc8ee", "left", false); txt(g, b, x + 26, 186 + i * 51, 20, "#ffffff", "left", false); }); });
      panel(g, 30, 486, 1220, 184); const T0 = [["b_gem", "Bump blocks from below."], ["gem0", "100 gems = extra life."], ["star0", "Three sleeping stars hide in every level."], ["i_cape", "Blanket cape: glide with JUMP, break bricks."], ["i_wand", "Star wand: shoot bouncing stars."], ["check1", "Pillows are checkpoints and heal a heart."]];
      T0.forEach(([n, s], i) => { const x = 74 + (i % 2) * 600, y = 526 + Math.floor(i / 2) * 50; Gfx.spr(g, n, x + 10, n === "check1" ? y + 22 : y, { s: n[0] === "b" ? 0.62 : n === "check1" ? 0.46 : n === "star0" ? 0.7 : 0.85 }); txt(g, s, x + 48, y, 20, "#ffffff", "left", false); });
      if (Math.floor(this.t * 2) % 2 === 0) txt(g, "PRESS ANY BUTTON", W / 2, H - 24, 20, "#fff6b0");
    },
  };

  /* ---------- Story pictures with a story teller ---------- */
  const STORY = {
    in: [["st1", "in1", "Lulu was just falling asleep, when suddenly..."], ["st2", "in2", "...a grumpy Nightmare climbed through her window and stole the morning clock!"], ["st3", "in3", "It broke into five golden pieces, scattered over the land of dreams. And without the clock, morning will never come."], ["st4", "in4", "\"Not in MY dream!\" said Lulu. And off she hopped."]],
    end: [["en1", "en1", "When the storm was over, there was only a tiny little cloud. It could never fall asleep, because it was afraid of the dark."], ["en2", "en2", "So Lulu gave it the best thing against bad dreams: a hug."], ["en3", "en3", "The clock was whole again, the sun came up, and everybody danced."], ["en4", "en4", "Good morning, Lulu! And psst... don't wake the little cloud."]],
  };
  // Every picture moves on its own clock and goes on moving while the next one is faded in; the next one only comes when the story teller has finished.
  const FADE = 1.2, soft = (k) => k * k * (3 - 2 * k), still = (g, n, i, t) => picture(g, n, 1.03 + t * 0.007, (i % 2 ? 1 : -1) * t * 2, 0);
  States.story = {
    t: 0, i: 0, old: null, late: false,
    enter(o) { this.o = o; this.i = 0; this.t = 0; this.quiet = 0; this.said = this.want = false; this.old = null; for (const p of STORY[o.k]) As.load(p[0]); this.late = !As.img[STORY[o.k][0][0]]; A.playSong(o.k === "in" ? "story" : "ending"); A.setDuck(true); XA.Main.setCursor(true); },
    leave() { if (iris.cb) return; A.hush(); A.setDuck(false); this.o.next(); },
    next() {
      const L0 = STORY[this.o.k]; if (iris.cb) return; if (this.i >= L0.length - 1) { this.leave(); return; }
      if (!As.img[L0[this.i + 1][0]]) return; // still loading: the present picture stays
      A.hush(); this.old = { i: this.i, t: this.t }; this.i++; this.t = 0; this.quiet = 0; this.said = false; this.late = false;
    },
    input() { if (I.hit("back") || I.hit("pause")) { this.leave(); return; } if (this.t > 0.25 && click() && !this.want) { A.sfx("ok"); this.want = true; } }, // waits for the end of the fade
    update(dt) {
      const p = STORY[this.o.k][this.i]; if (!As.img[p[0]]) return; this.t += dt; if (this.old) { this.old.t += dt; if (this.t >= FADE) this.old = null; }
      if (!this.said && this.t > (this.i ? 0.8 : 0.6)) { this.said = true; A.speak("v_" + p[1]); if (p[1] === "in2") A.sfx("mare", 0.6); if (p[1] === "en1") A.sfx("sob", 0.5); if (p[1] === "en3") A.sfx("cheer", 0.7); if (p[1] === "en4") A.sfx("ring", 0.35); }
      if (this.want && this.t >= FADE) { this.want = false; this.next(); return; } if (this.said && !A.speaking()) this.quiet += dt; if (this.quiet > 1.3 && this.t > (A.muted || !A.ctx || !A.sfxVol ? p[2].length * 0.075 + 2.6 : 5)) this.next();
    },
    draw(g) {
      const L0 = STORY[this.o.k], p = L0[this.i], t = this.t, k = soft(clamp(t / FADE, 0, 1));
      if (this.old) { still(g, L0[this.old.i][0], this.old.i, this.old.t); g.globalAlpha = k; } still(g, p[0], this.i, t); g.globalAlpha = 1; if (this.late && k < 1) { g.globalAlpha = 1 - k; g.fillStyle = "#2a1450"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      floaters(g, performance.now() / 1000); const l = g.createLinearGradient(0, H - 230, 0, H); l.addColorStop(0, "rgba(28,8,56,0)"); l.addColorStop(0.5, "rgba(28,8,56,0.72)"); l.addColorStop(1, "rgba(28,8,56,0.92)"); g.fillStyle = l; g.fillRect(0, H - 230, W, 230);
      if (this.old) { g.globalAlpha = clamp(1 - t / 0.45, 0, 1); wrap(g, L0[this.old.i][2], W / 2, H - 108, 1050, 40, 31, "#fff8e0"); g.globalAlpha = 1; }
      const n = Math.floor(Math.max(0, t - (this.i ? 0.7 : 0.5)) * 34); if (n > 0) wrap(g, p[2], W / 2, H - 108, 1050, 40, 31, "#fff8e0", "center", n); txt(g, "JUMP: next · ESC: skip", W - 20, H - 18, 15, "#ffd0f0", "right"); for (let i = 0; i < L0.length; i++) Gfx.spr(g, "q_star", W / 2 - 60 + i * 40, H - 24, { s: i === this.i ? 0.42 + 0.28 * k : this.old && i === this.old.i ? 0.7 - 0.28 * k : 0.42, a: i < this.i ? 1 : i === this.i ? 0.4 + 0.6 * k : 0.4 });
    },
  };

  /* ---------- The world map: a patchwork quilt ---------- */
  const NODE = [[130, 490], [185, 580], [330, 578], [450, 607], [655, 576], [762, 540], [900, 490], [1036, 447], [890, 425], [760, 368], [597, 310], [728, 224], [850, 195], [946, 222], [1040, 180]];
  const WAY = { 0: [[165, 530]], 2: [[400, 585]], 3: [[520, 630], [600, 615]], 5: [[800, 502]], 6: [[1010, 494], [1052, 472]], 7: [[975, 442]], 8: [[850, 398], [820, 368]], 9: [[690, 368], [640, 332]], 10: [[660, 262]], 11: [[790, 202]] };
  States.map = {
    t: 0, sel: 0, x: 0, y: 0, enter(o) { this.t = 0; this.new = o && o.fresh; this.sel = clamp(G.run.level, 0, Math.max(reached(), G.run.level)); const q = NODE[this.new && this.sel > 0 ? this.sel - 1 : this.sel]; this.x = q[0]; this.y = q[1]; this.path = this.new && this.sel > 0 ? [...(WAY[this.sel - 1] || []), NODE[this.sel]] : []; A.setDuck(false); A.playSong("story"); A.ambient(null, 0); XA.Main.setCursor(true); this.load(); },
    load() { G.need(this.sel); }, max() { return Math.max(reached(), G.run.level, G.cheat ? N - 1 : 0); },
    move(d) { const n = this.sel + d; if (n < 0 || n > this.max() || this.path.length) { A.sfx("bump", 0.5); return; } const w = d > 0 ? WAY[this.sel] || [] : [...(WAY[n] || [])].reverse(); this.sel = n; this.path = [...w, NODE[n]]; A.sfx("move"); this.load(); },
    play() { if (iris.cb || this.path.length) return; G.run.level = this.sel; A.sfx("ok"); A.stopMusic(0.5); const n = this.sel; change("card", {}, NODE[n][0], NODE[n][1] - 30); },
    input() { if (I.hit("back")) { A.sfx("back"); change("title"); return; } if (I.hit("right") || I.hit("up")) this.move(1); else if (I.hit("left") || I.hit("down")) this.move(-1); if (I.mouse.clicked) { let b = -1; NODE.forEach((q, i) => { if (Math.hypot(I.mouse.x - q[0], I.mouse.y - q[1]) < 34 && i <= this.max()) b = i; }); if (b === this.sel) this.play(); else if (b >= 0) { this.sel = b; this.path = [NODE[b]]; A.sfx("move"); this.load(); } } if (I.hit("confirm") || I.pressed.has("Space") || I.pad.pressed.has(0)) this.play(); },
    update(dt) { this.t += dt; if (this.path.length && (!this.new || this.t > 0.9)) { const q = this.path[0], d = Math.hypot(q[0] - this.x, q[1] - this.y), v = 330 * dt; this.f = q[0] < this.x ? -1 : 1; if (d <= v) { this.x = q[0]; this.y = q[1]; this.path.shift(); if (!this.path.length) A.sfx("check", 0.5); } else { this.x += ((q[0] - this.x) / d) * v; this.y += ((q[1] - this.y) / d) * v; } } },
    draw(g) {
      picture(g, "map"); const t = this.t + 1, m = this.max(); g.fillStyle = "rgba(28,8,56,0.12)"; g.fillRect(0, 0, W, H); floaters(g, t);
      NODE.forEach((q, i) => { const on = i <= m, done = i < Math.max(reached(), 0) || starsOf(i) > 0, boss = i % 3 === 2, r = (boss ? 25 : 20) + (i === this.sel ? 2 + Math.sin(t * 5) * 2 : 0); if (i === this.sel) Gfx.glow(g, q[0], q[1], 76, "rgba(255,240,150,1)", 0.8); g.fillStyle = "#3a1450"; g.beginPath(); g.ellipse(q[0], q[1] + 4, r + 4, r * 0.8 + 4, 0, 0, TAU); g.fill(); g.fillStyle = !on ? "#7a7090" : done ? "#ffd84a" : "#ff6ab0"; g.beginPath(); g.ellipse(q[0], q[1], r, r * 0.8, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,0.45)"; g.beginPath(); g.ellipse(q[0] - r * 0.2, q[1] - r * 0.35, r * 0.5, r * 0.2, -0.2, 0, TAU); g.fill(); if (boss) big(g, "!", q[0], q[1], 26, "#ffffff"); const b = starsOf(i); if (on) for (let k = 0; k < 3; k++) Gfx.spr(g, "q_star", q[0] - 16 + k * 16, q[1] + r * 0.8 + 12, { s: 0.4, a: (b >> k) & 1 ? 1 : 0.28 }); });
      const mv = this.path.length > 0; Gfx.spr(g, mv ? Gfx.fr("l_run", t, 16) : Gfx.fr("l_idle", t, 10), this.x, this.y + 4, { s: 0.78, sx: this.f || 1 });
      const d = L.DEFS[this.sel], w = L.WORLDS[d.world]; panel(g, 24, 22, 560, 118, 0.88); big(g, `WORLD ${label(this.sel)}`, 48, 56, 32, "#fff06a", "left"); txt(g, w.name.toUpperCase(), 236, 58, 18, "#9af0ff", "left"); big(g, d.name, 48, 100, 33, "#ffffff", "left"); const b = starsOf(this.sel); for (let k = 0; k < 3; k++) Gfx.spr(g, "star0", 462 + k * 42, 57, { s: 0.62, a: (b >> k) & 1 ? 1 : 0.22 });
      let sum = 0; for (let i = 0; i < N; i++) sum += bits(starsOf(i)); panel(g, W - 316, H - 82, 292, 60, 0.88); Gfx.spr(g, "star0", W - 280, H - 52, { s: 0.68 }); big(g, `${sum} / ${N * 3}`, W - 250, H - 51, 30, "#fff06a", "left"); Gfx.spr(g, "i_heart", W - 82, H - 52, { s: 0.62 }); big(g, "×" + G.run.lives, W - 42, H - 51, 26);
      txt(g, "◄ ► choose · JUMP play · ESC title", 30, H - 22, 18, "#ffffff", "left");
    },
  };

  /* ---------- Level card ---------- */
  States.card = {
    t: 0, ok: false, enter(o) { this.t = 0; this.o = o || {}; this.ok = false; const n = G.run.level, me = (this.key = {}); this.list = null; if (n === N - 1) for (const p of STORY.end) As.load(p[0]);
      Promise.all([G.need(n), Promise.race([Promise.all([L.DEFS[n].music].concat(G.songs(n)).map(A.prepare)), new Promise((r) => setTimeout(r, 5000))])]).then(() => { if (this.key === me) { G.tidy(n); this.list = Object.keys(As.img).filter((k) => /^(atlas|sky|tex|cap)/.test(k)); } }); XA.Main.setCursor(false); },
    input() { if (this.ok && this.t > 0.7 && click()) this.start(); }, start() { if (iris.cb) return; change("play", this.o); }, update(dt) { this.t += dt; if (this.ok && this.t > 2.4) this.start(); },
    draw(g) {
      // every picture is shown once behind the card, so that the graphics chip has them all before the level starts
      if (this.list && !this.ok) { const im = As.img[this.list.pop()]; if (im) g.drawImage(im, 0, 0, W, H); if (!this.list.length) this.ok = true; }
      const n = G.run.level, d = L.DEFS[n], t = this.t, k = 1 - Math.pow(1 - clamp(t * 2.2, 0, 1), 3); const im = As.img["sky" + d.sky]; if (im) { const h = d.tower ? (W * im.height) / im.width : H, w = d.tower ? W : (h * im.width) / im.height; g.drawImage(im, d.tower ? 0 : -(w - W) * (0.3 + t * 0.02), d.tower ? -(h - H) * 0.8 : 0, w, h); } else { g.fillStyle = "#2a1450"; g.fillRect(0, 0, W, H); } dim(g, 0.38); floaters(g, t); g.save(); g.translate((1 - k) * -700, 0); big(g, `WORLD ${label(n)}`, W / 2, 190, 44, "#9af0ff"); g.restore(); g.save(); g.translate((1 - k) * 900, 0); big(g, d.name, W / 2, 268, 76, "#fff06a"); g.restore(); g.globalAlpha = clamp(t * 2 - 1, 0, 1); txt(g, d.sub, W / 2, 344, 30, "#ffffff"); g.globalAlpha = 1; Gfx.spr(g, Gfx.fr("l_run", t, 16), W / 2 - 70, 560, { s: 1.5 }); big(g, "× " + G.run.lives, W / 2 + 70, 510, 48, "#ffffff", "left"); if (!this.ok) txt(g, "dreaming up...", W / 2, H - 40, 20, "#ffd0f0"); },
  };

  /* ---------- Play ---------- */
  States.play = {
    paused: false, t: 0,
    pauseMenu: makeMenu([
      { label: "RESUME", action: () => { States.play.paused = false; A.setDuck(false); } }, { label: "OPTIONS", action: () => go("options", "play") }, { label: "WORLD MAP", action: () => { States.play.paused = false; A.setDuck(false); A.stopMusic(); change("map"); } }, { label: "QUIT TO TITLE", action: () => { States.play.paused = false; A.setDuck(false); A.stopMusic(); change("title"); } },
    ], W / 2, 270, 460, 62, 14),
    enter(o) { if (o && o.resume) { this.paused = true; return; } this.paused = false; this.done = false; this.t = 0; this.ct = 0; this.cnt = null; G.start(G.run.level, o && o.at); XA.Main.setCursor(false); },
    pause() { if (!this.paused && C.s && !C.s.p.dead && C.s.phase === "play" && !iris.cb) { this.paused = true; this.pauseMenu.sel = 0; A.sfx("back"); A.setDuck(true); A.ambient(null, 0); } },
    skip() { if (this.done || iris.cb) return; this.done = true; G.run.cheated = true; A.stopMusic(); this.forward(); },
    forward() { const n = G.run.level; if (n >= N - 1) { change("story", { k: "end", next: () => change("ending") }); return; } reach(n + 1); G.run.level = n + 1; change("map", { fresh: true }); },
    input() {
      if (this.paused) { if (I.hit("pause") || I.hit("back")) { this.paused = false; A.setDuck(false); A.sfx("ok"); return; } menuInput(this.pauseMenu); return; }
      if (I.hit("pause")) { this.pause(); return; } if (G.cheat && I.pressed.has("KeyQ")) { this.skip(); return; } G.input();
    },
    update(dt) {
      XA.Main.setCursor(this.paused || G.mouseMode); if (this.paused) return; this.t += dt; const s = C.s; G.update(dt); if (G.bot === null) { const i = C.inp; if (i) { i.jumpHit = i.fire = i.dHit = false; } }
      if (s.p.dead > 2.1 && !this.done) { this.done = true; const r = G.run; r.lives--; r.power = 0; r.hearts = 3; if (r.lives > 0) { const at = C.s.check; change("play", { at }, W / 2, H / 2); } else change("gameover"); }
      if (s.phase === "clear" && s.phaseT > 1.6) { if (!this.cnt) this.cnt = { time: Math.floor(s.time), t: 0 }; this.cnt.t += dt; if (this.cnt.t > 0.6 && s.time > 0) { const d = Math.min(s.time, dt * 130); s.time -= d; C.score(Math.round(d * 50)); if (Math.floor(this.cnt.t * 18) !== Math.floor((this.cnt.t - dt) * 18)) A.sfx("tick"); } if (s.time <= 0) { this.ct += dt; if (this.ct > 1.5 && !this.done) { this.done = true; const n = G.run.level; if (!G.run.cheated) keepStars(n, s.got); if (bits(s.got) === 3) C.score(10000); G.run.hearts = 3; this.forward(); } } }
      keepGear();
    },
    draw(g) {
      if (!this.paused) G.al = XA.Main.alpha; G.render(g, G.al); const s = C.s; hud(g, s, this.t);
      if (this.t < 2.4 && !this.paused) { const a = clamp(Math.min(this.t * 3, (2.4 - this.t) * 2), 0, 1); g.globalAlpha = a; big(g, G.lv.def.name, W / 2, 190, 52, "#fff06a"); g.globalAlpha = 1; }
      if (s.phase === "clear" && s.phaseT > 1.2) { const k = clamp((s.phaseT - 1.2) * 3, 0, 1), y = -340 + 450 * (1 - Math.pow(1 - k, 3)); panel(g, W / 2 - 300, y, 600, 300, 0.9); big(g, s.boss ? "SWEET DREAMS!" : "SLEEP TIGHT!", W / 2, y + 52, 50, "#fff06a"); for (let i = 0; i < 3; i++) { const on = (s.got >> i) & 1; Gfx.spr(g, on ? Gfx.fr("star", s.t + i, 10) : "star0", W / 2 - 100 + i * 100, y + 134, { s: on ? 1.25 + 0.08 * Math.sin(s.t * 5 + i) : 1.1, a: on ? 1 : 0.2 }); } txt(g, "TIME BONUS", W / 2 - 200, y + 212, 24, "#9af0ff", "left"); big(g, U.fmt(Math.floor(s.time) * 50), W / 2 + 200, y + 212, 30, "#ffffff", "right"); txt(g, "SCORE", W / 2 - 200, y + 254, 24, "#9af0ff", "left"); big(g, U.fmt(G.run.score), W / 2 + 200, y + 254, 32, "#fff06a", "right"); }
      if (this.paused) { dim(g, 0.55); big(g, "PAUSED", W / 2, 190, 76, "#fff06a"); menuDraw(g, this.pauseMenu, performance.now() / 1000); }
    },
  };
  function hud(g, s, t) {
    const r = G.run, p = s.p; for (let i = 0; i < 3; i++) { const on = i < r.hearts, b = on && r.hearts === 1 ? 1 + 0.12 * Math.sin(t * 9) : 1; Gfx.spr(g, "i_heart", 38 + i * 46, 36, { s: 0.8 * b, a: on ? 1 : 0.25 }); }
    Gfx.spr(g, "l_idle0", 40, 118, { s: 0.42 }); big(g, "×" + r.lives, 66, 98, 26, "#ffffff", "left"); if (r.power > 0) Gfx.spr(g, r.power > 1 ? "i_wand" : "i_cape", 142, 96, { s: 0.72 });
    Gfx.spr(g, Gfx.fr("gem", t, 10), 212, 37); big(g, "×" + String(r.gems).padStart(2, "0"), 236, 38, 30, "#ffffff", "left"); for (let i = 0; i < 3; i++) Gfx.spr(g, "star0", 338 + i * 40, 36, { s: 0.55, a: (s.got >> i) & 1 ? 1 : 0.25 });
    big(g, String(r.score).padStart(7, "0"), W - 24, 36, 34, "#ffffff", "right"); const low = s.time < 30; big(g, "⏱".slice(1) + String(Math.ceil(s.time)), W - 24, 78, 26, low && Math.floor(t * 4) % 2 ? "#ff6a6a" : "#fff06a", "right"); txt(g, "TIME", W - 84, 78, 16, "#ffd0f0", "right");
    if (G.cheat) txt(g, "DAYDREAM · Q skips the level", W / 2, H - 14, 15, "#fff6b0");
    let y = 92; for (const [n, v, m] of [["i_clock", s.freeze, 8], ["i_bubble", s.shield, 10], ["lamp1", s.light < 1000 && G.lv.def.dark ? s.light : 0, 9]]) if (v > 0) { Gfx.spr(g, n, W / 2 - 90, n === "lamp1" ? y + 22 : y, { s: 0.55 }); g.fillStyle = "rgba(46,20,92,0.8)"; g.beginPath(); g.roundRect(W / 2 - 62, y - 9, 170, 18, 9); g.fill(); g.fillStyle = "#8ae8ff"; g.beginPath(); g.roundRect(W / 2 - 59, y - 6, Math.max(12, 164 * clamp(v / m, 0, 1)), 12, 6); g.fill(); y += 40; }
    const b = s.boss; if (b && !b.dead && b.st !== "in" && !b.sad) { const w = 460; big(g, C.Boss.DEF[b.n].name, W / 2, 32, 27, "#ffd0f0"); g.fillStyle = "rgba(46,20,92,0.9)"; g.strokeStyle = "#ffcdf0"; g.lineWidth = 3; g.beginPath(); g.roundRect(W / 2 - w / 2, 50, w, 22, 11); g.fill(); g.stroke(); const f = clamp(b.hp / b.max, 0, 1); const l = g.createLinearGradient(0, 50, 0, 72); l.addColorStop(0, "#ff9ac8"); l.addColorStop(1, "#e8306a"); g.fillStyle = l; g.beginPath(); g.roundRect(W / 2 - w / 2 + 4, 54, Math.max(14, (w - 8) * f), 14, 7); g.fill(); }
    if (s.tip && s.t - s.tip[1] < 0.4) { g.font = `600 24px ${BODY}`; const w = Math.min(1100, g.measureText(s.tip[0]).width + 70); panel(g, W / 2 - w / 2, H - 116, w, 66, 0.86); txt(g, s.tip[0], W / 2, H - 82, 24, "#ffffff", "center", false); }
  }

  /* ---------- Game over, ending ---------- */
  function afterGame() { const r = G.run, k = r.cheated ? -1 : HS.rank(r.score); change(k >= 0 ? "nameentry" : "highscores"); }
  States.gameover = {
    t: 0, menu: null, enter() { this.t = 0; As.load("over"); A.stopMusic(); A.sfx("yawn"); A.playSong("story"); A.ambient(null, 0); XA.Main.setCursor(true); }, input() { if (this.t > 1.4 && (click() || I.hit("back"))) afterGame(); }, update(dt) { this.t += dt; if (this.t > 12) afterGame(); },
    draw(g) { picture(g, "over", 1.02 + this.t * 0.004); const l = g.createLinearGradient(0, 0, 0, 260); l.addColorStop(0, "rgba(28,8,56,0.85)"); l.addColorStop(1, "rgba(28,8,56,0)"); g.fillStyle = l; g.fillRect(0, 0, W, 260); big(g, "GAME OVER", W / 2, 84, 84, "#ff7ac0"); txt(g, "Lulu fell out of bed. You can CONTINUE on the title screen.", W / 2, 160, 28); big(g, "SCORE " + U.fmt(G.run.score), W / 2, H - 50, 40, "#fff06a"); },
  };
  const CAST = [["l_cheer", "LULU", 1.5], ["bertha", "BIG BERTHA", 0.42], ["bug", "LADY GRIM", 1.5], ["bee", "CAPTAIN BUZZ", 1.4], ["bToad", "GRUMPY TOADSTOOL", 0.62], ["bat", "FLAPSTER", 1.3], ["miner", "DIGBY", 1.3], ["jellyf", "MADAME BLUB", 1.3], ["bMole", "MOLE KING ROCKBERT", 0.62], ["gummy", "GUMBERT", 1.4], ["muffin", "MUFFIN MISCHIEF", 1.3], ["bBlob", "BUBBLEGUM BLOB", 0.7], ["gob", "THE BIG GOBSTOPPER", 0.4], ["soldier", "SERGEANT CORK", 1.2], ["ball", "BOUNCY BO", 1.5], ["bJack", "JOLLY JACK", 0.66], ["ghost", "LEFT SOCK", 1.4], ["clocky", "TICKY TOCKY", 1.4], ["cloudlet", "THE LITTLE NIGHTMARE", 1.1]];
  States.ending = {
    t: 0, enter() { this.t = 0; G.run.score += G.run.cheated ? 0 : G.run.lives * 5000; for (let i = 1; i < 6; i++) As.group(i); As.load("en3"); A.playSong("ending"); XA.Main.setCursor(true); }, input() { if (this.t > 2 && (I.hit("confirm") || I.hit("back") || I.mouse.clicked)) afterGame(); }, update(dt) { this.t += dt; if (this.t > CAST.length * 2.6 + 16) afterGame(); },
    draw(g) {
      const t = this.t; picture(g, "en3", 1.05, Math.sin(t * 0.2) * 14, 0); dim(g, 0.5); floaters(g, t); const k = Math.floor((t - 1) / 2.6), f = ((t - 1) / 2.6) % 1;
      if (t < 1) return; if (k < CAST.length) { const [n, name, s] = CAST[k], x = W / 2 + (f < 0.16 ? Math.pow(1 - f / 0.16, 2) * 800 : f > 0.86 ? -Math.pow((f - 0.86) / 0.14, 2) * 900 : 0), c = Gfx.size(n + "0"); big(g, "STARRING", W / 2, 96, 34, "#9af0ff"); if (As.pages[As.FR[n + "0"][0]]) { g.save(); g.fillStyle = "rgba(20,0,40,0.3)"; g.beginPath(); g.ellipse(x, 500, c[0] * s * 0.42, 16, 0, 0, TAU); g.fill(); g.restore(); const fl = ["bee", "bat", "jellyf", "ghost", "cloudlet", "gob"].includes(n); Gfx.spr(g, Gfx.fr(n, t, 12), x, fl ? 380 + Math.sin(t * 3) * 14 : 500, { s: s * 1.25 }); } big(g, name, x, 580, 54, "#fff06a"); }
      else { big(g, "THE END", W / 2, 210, 110, "#fff06a"); txt(g, "Thank you for dreaming along!", W / 2, 320, 36); let q = 0; for (let i = 0; i < N; i++) q += bits(starsOf(i)); Gfx.spr(g, Gfx.fr("star", t, 10), W / 2 - 80, 410, { s: 1.1 }); big(g, `${q} / ${N * 3}`, W / 2 - 34, 412, 44, "#ffffff", "left"); if (q >= N * 3) txt(g, "You have woken every star. You are the queen of dreams!", W / 2, 470, 28, "#ffd0f0"); big(g, "SCORE " + U.fmt(G.run.score), W / 2, 560, 48); }
    },
  };

  /* ---------- Highscores and name entry ---------- */
  States.highscores = {
    t: 0, mark: -1, enter(o) { this.t = 0; this.mark = o && o.mark !== undefined ? o.mark : -1; this.attract = !!(o && o.attract); if (!this.attract) A.playSong("title"); XA.Main.setCursor(true); }, input() { if (this.t > 0.4 && (I.hit("back") || click() || (this.attract && (I.pressed.size || I.pad.pressed.size)))) { A.sfx("back"); go("title"); } }, update(dt) { this.t += dt; if (this.attract && this.t > 12) go("title"); },
    draw(g) { titleBack(g, this.t); dim(g, 0.42); big(g, "SWEETEST DREAMERS", W / 2, 58, 56, "#fff06a"); panel(g, W / 2 - 410, 104, 820, 552, 0.86); [["RANK", -350, "left"], ["NAME", -230, "left"], ["WORLD", 120, "center"], ["SCORE", 360, "right"]].forEach(([s, x, a]) => txt(g, s, W / 2 + x, 138, 19, "#9af0ff", a, false)); HS.list().forEach((e, i) => { const y = 182 + i * 46, hl = i === this.mark; if (hl) { g.fillStyle = `rgba(255,120,200,${0.45 + 0.2 * Math.sin(this.t * 6)})`; g.beginPath(); g.roundRect(W / 2 - 380, y - 21, 760, 42, 16); g.fill(); } const c = i < 3 ? "#fff06a" : "#ffffff"; big(g, i + 1 + ".", W / 2 - 350, y, 27, c, "left"); big(g, e.name, W / 2 - 230, y, 27, c, "left"); big(g, String(e.stage), W / 2 + 120, y, 25, c); big(g, U.fmt(e.score), W / 2 + 360, y, 27, c, "right"); }); txt(g, "Scores are saved in this browser.", W / 2, H - 28, 20); },
  };
  const KEYS = ["ABCDEFGHIJ", "KLMNOPQRST", "UVWXYZ0123", "456789.-! "];
  States.nameentry = {
    t: 0, name: "", sel: 0, rank: 0, enter() { this.t = 0; this.name = Store.get("lastName", ""); this.sel = 0; this.rank = HS.rank(G.run.score); A.playSong("title"); XA.Main.setCursor(true); },
    cells() { const o = []; KEYS.forEach((row, r) => [...row].forEach((ch, c) => o.push({ ch, x: W / 2 - 330 + c * 66, y: 316 + r * 62, w: 58, h: 54 }))); o.push({ ch: "DEL", x: W / 2 - 330, y: 566, w: 190, h: 54 }, { ch: "SAVE", x: W / 2 - 124, y: 566, w: 250, h: 54 }, { ch: "SKIP", x: W / 2 + 142, y: 566, w: 190, h: 54 }); return o; },
    press(ch) { if (ch === "DEL") { this.name = this.name.slice(0, -1); A.sfx("back"); } else if (ch === "SAVE") this.save(); else if (ch === "SKIP") { A.sfx("back"); go("highscores"); } else if (this.name.length < 10) { this.name += ch; A.sfx("move"); } },
    save() { const n = this.name.trim() || "DREAMER"; Store.set("lastName", n); const k = HS.add(n, G.run.score, label(G.run.level)); A.sfx("ok"); go("highscores", { mark: k }); },
    input() {
      if (this.t < 0.4) return; for (const ch of I.typed) { const c = ch.toUpperCase(); if (/^[A-Z0-9 .\-!ÄÖÜ]$/.test(c) && this.name.length < 10) { this.name += c; A.sfx("move"); } } if (I.pressed.has("Backspace")) { this.name = this.name.slice(0, -1); A.sfx("back"); } if (I.pressed.has("Enter") || I.pressed.has("NumpadEnter")) { this.save(); return; } if (I.pressed.has("Escape")) { A.sfx("back"); go("highscores"); return; }
      const cells = this.cells(), nav = (d) => I.rep.has("Arrow" + d[0].toUpperCase() + d.slice(1)) || I.pad.dir.has(d) || I.pad.pressed.has({ up: 12, down: 13, left: 14, right: 15 }[d]), ro = (i) => (i >= 40 ? 4 : Math.floor(i / 10)), co = (i) => (i >= 40 ? i - 40 : i % 10); let s = this.sel;
      if (nav("right")) s = s >= 40 ? 40 + ((s - 39) % 3) : ro(s) * 10 + ((co(s) + 1) % 10); if (nav("left")) s = s >= 40 ? 40 + ((s - 38) % 3) : ro(s) * 10 + ((co(s) + 9) % 10); if (nav("down")) s = s >= 40 ? Math.min(9, (s - 40) * 4) : s >= 30 ? 40 + Math.min(2, Math.floor(co(s) / 3.4)) : s + 10; if (nav("up")) s = s >= 40 ? 30 + (s - 40) * 4 : s < 10 ? 40 + Math.min(2, Math.floor(s / 3.4)) : s - 10; if (s !== this.sel) { this.sel = s; A.sfx("move"); }
      let hi = -1; cells.forEach((c, i) => { if (inRect(I.mouse, c.x, c.y, c.w, c.h)) hi = i; }); if (I.mouse.moved && hi >= 0) this.sel = hi; if (I.pad.pressed.has(0) || (I.mouse.clicked && hi >= 0)) this.press(cells[this.sel].ch); if (I.pad.pressed.has(1)) this.press("DEL"); if (I.pad.pressed.has(9)) this.save();
    },
    update(dt) { this.t += dt; },
    draw(g) { titleBack(g, this.t); dim(g, 0.6); big(g, "NEW HIGHSCORE", W / 2, 66, 62, "#fff06a"); txt(g, `Rank ${this.rank + 1} with ${U.fmt(G.run.score)} points`, W / 2, 128, 28); txt(g, "Enter your name to join the list - or skip it.", W / 2, 164, 22, "#ffd0f0"); panel(g, W / 2 - 260, 196, 520, 86, 0.9); big(g, this.name + (this.name.length < 10 && Math.floor(this.t * 2.5) % 2 ? "_" : " "), W / 2, 240, 44); this.cells().forEach((c, i) => { const s = i === this.sel; g.fillStyle = s ? "#f0489c" : c.ch.length > 1 ? "rgba(80,150,255,0.6)" : "rgba(86,46,170,0.9)"; g.strokeStyle = s ? "#ffffff" : "rgba(216,184,255,0.6)"; g.lineWidth = 3; g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 14); g.fill(); g.stroke(); big(g, c.ch === " " ? "␣" : c.ch, c.x + c.w / 2, c.y + c.h / 2 + 1, c.ch.length > 1 ? 24 : 28); }); txt(g, "Type with the keyboard · Enter saves · Esc skips · Gamepad: A types, B deletes, START saves", W / 2, H - 40, 19, "#ffd0f0"); },
  };
})(window.XA);
