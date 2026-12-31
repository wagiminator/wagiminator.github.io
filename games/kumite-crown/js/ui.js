/* Kumite Crown: screens - loading, title, character select, VS, fight, continue, ending, options and help */
"use strict";

(function (KC) {
  const U = KC.U, I = KC.Input, D = KC.Draw, S = KC.Settings;
  const States = (KC.States = {});
  let setState = null;
  KC.bindStates = (fn) => (setState = fn);

  const Game = (KC.Game = { mode: "arcade", hiscore: KC.Store.get("hiscore", 0) });

  const blink = (t, rate = 30) => Math.floor(t / rate) % 2 === 0;
  function portrait(ctx, id, kind, x, y, flip, scale = 1) {
    const P = KC.DATA.portraits[id][kind], img = KC.Assets.img.portraits;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, P.x, P.y, P.w, P.h, flip ? -P.w * scale : 0, 0, P.w * scale, P.h * scale);
    ctx.restore();
    return P;
  }
  function vignette(ctx, a = 0.5) {
    const g = ctx.createLinearGradient(0, 0, 0, U.H);
    g.addColorStop(0, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, U.W, U.H);
  }
  function menu(ctx, items, sel, x, y, gap = 20, size = 12) {
    items.forEach((it, i) => {
      const on = i === sel;
      D.text(ctx, (on ? "> " : "  ") + it, x, y + i * gap, size, on ? "#ffd23f" : "#e8e0f0", "center", true);
    });
  }
  function menuNav(dt, n, sel) {
    const d = I.menuDir(dt);
    if (d === "up") { KC.Audio.sfx("cursor", 0.6); return (sel + n - 1) % n; }
    if (d === "down") { KC.Audio.sfx("cursor", 0.6); return (sel + 1) % n; }
    return sel;
  }
  function pointerPick(items, x, y, gap, w = 220) {
    const p = I.pointer;
    if (!p || !(p.clicked || p.moved)) return -1;
    for (let i = 0; i < items.length; i++) if (Math.abs(p.x - x) < w / 2 && p.y >= y + i * gap - 4 && p.y < y + i * gap + gap - 4) return i;
    return -1;
  }

  /* ---------- loading ---------- */
  States.boot = {
    enter() { this.p = 0; this.done = false; KC.Assets.load((p) => (this.p = p), () => (this.done = true)); },
    update() { if (this.done) setState("title"); },
    draw(ctx) {
      ctx.fillStyle = "#0b0716"; ctx.fillRect(0, 0, U.W, U.H);
      D.text(ctx, "LOADING", U.W / 2, 160, 12, "#ffd23f", "center");
      ctx.fillStyle = "#2a2040"; ctx.fillRect(170, 186, 300, 8);
      ctx.fillStyle = "#ffd23f"; ctx.fillRect(170, 186, 300 * this.p, 8);
    },
  };

  /* ---------- title ---------- */
  const TITLE_ITEMS = ["ARCADE", "VERSUS", "OPTIONS", "HOW TO PLAY"];
  States.title = {
    enter() { this.t = 0; this.sel = this.sel || 0; this.started = this.started || false; KC.Audio.music("mus_title"); I.arrowsForP1 = true; this.said = false; },
    update(dt) {
      this.t++;
      if (!this.started) {
        if (I.confirm() || I.pointer && I.pointer.clicked || I.players.some((p) => p.any)) {
          this.started = true; KC.Audio.init(); KC.Audio.music("mus_title");
          if (!this.said) { this.said = true; setTimeout(() => KC.Audio.voice("ann_title"), 150); }
          KC.Audio.sfx("select");
        }
        return;
      }
      this.sel = menuNav(dt, TITLE_ITEMS.length, this.sel);
      const pk = pointerPick(TITLE_ITEMS, U.W / 2, 238, 20);
      if (pk >= 0) this.sel = pk;
      if (I.confirm() || pk >= 0 && I.pointer.clicked) {
        KC.Audio.sfx("select");
        const it = TITLE_ITEMS[this.sel];
        if (it === "ARCADE") { Game.mode = "arcade"; setState("select"); }
        else if (it === "VERSUS") { Game.mode = "versus"; setState("select"); }
        else if (it === "OPTIONS") setState("options");
        else setState("help");
      }
    },
    draw(ctx) {
      ctx.drawImage(KC.Assets.img.title, 0, 0);
      vignette(ctx, 0.85);
      const lg = KC.Assets.img.logo;
      const bob = Math.round(Math.sin(this.t / 30) * 2);
      ctx.drawImage(lg, Math.round(U.W / 2 - lg.width / 2), 8 + bob);
      if (!this.started) {
        if (blink(this.t)) D.text(ctx, I.touchActive ? "TAP TO START" : "PRESS START", U.W / 2, 262, 14, "#fff", "center", true);
      } else {
        D.panel(ctx, U.W / 2 - 120, 226, 240, 92, 0.7);
        menu(ctx, TITLE_ITEMS, this.sel, U.W / 2, 238, 20, 11);
      }
      D.text(ctx, "F FULLSCREEN  M SOUND", 8, U.H - 18, 10, "#c8bce0", "left", true);
      D.text(ctx, "CC-BY-SA 3.0 wagiminator.github.io", U.W - 8, U.H - 18, 10, "#e8e0f0", "right", true);
    },
  };

  /* ---------- character select ---------- */
  States.select = {
    enter() {
      this.t = 0; this.time = 20 * 60;
      this.vs = Game.mode === "versus";
      I.arrowsForP1 = !this.vs;
      this.cur = [0, 1]; this.done = [false, !this.vs]; this.wait = 0;
      KC.Audio.music("mus_title");
      setTimeout(() => KC.Audio.voice("ann_choose"), 200);
    },
    update(dt) {
      this.t++;
      if (this.wait) { if (--this.wait === 0) this.go(); return; }
      if (--this.time <= 0) { this.done = [true, true]; this.wait = 40; return; }
      const players = this.vs ? [0, 1] : [0];
      for (const n of players) {
        if (this.done[n]) { if (I.cancel(n)) this.done[n] = false; continue; }
        const d = this.vs ? I.menuDirFor(n, dt) : I.menuDir(dt);
        const N = KC.ROSTER.length, C = 4;
        const c = this.cur[n] % C, r = Math.floor(this.cur[n] / C);
        if (d === "left") { this.cur[n] = r * C + (c + C - 1) % C; KC.Audio.sfx("cursor", 0.6); }
        if (d === "right") { this.cur[n] = r * C + (c + 1) % C; KC.Audio.sfx("cursor", 0.6); }
        if (d === "up" || d === "down") { this.cur[n] = ((r + 1) % Math.ceil(N / C)) * C + c; this.cur[n] = Math.min(N - 1, this.cur[n]); KC.Audio.sfx("cursor", 0.6); }
        // pointer / touch for player 1
        const p = I.pointer;
        if (n === 0 && p && (p.clicked || p.moved)) for (let i = 0; i < N; i++) {
          const x = this.slotX(i), y = this.slotY(i);
          if (p.x >= x && p.x < x + 58 && p.y >= y && p.y < y + 58) { this.cur[0] = i; if (p.clicked) this.pick(0); }
        }
        if (this.vs ? I.confirm(n) : I.confirm()) this.pick(n);
      }
      if (!this.vs && I.cancel()) setState("title");
      if (this.vs && I.key("Escape")) setState("title");
    },
    pick(n) {
      if (this.done[n]) return;
      this.done[n] = true;
      KC.Audio.sfx("select");
      KC.Audio.voice("ann_" + KC.ROSTER[this.cur[n]].id);
      if (this.done[0] && this.done[1]) this.wait = 50;
    },
    go() {
      const p1 = KC.ROSTER[this.cur[0]];
      if (this.vs) {
        const p2 = KC.ROSTER[this.cur[1]];
        Game.match = { def1: p1, def2: p2, pal1: "", pal2: p1 === p2 ? "_alt" : "", stage: U.pick([1, 2, 3, 4]), mode: "versus" };
        setState("vs");
      } else Arcade.start(p1);
    },
    slotX(i) { return U.W / 2 - 124 + (i % 4) * 62; },
    slotY(i) { return 236 + Math.floor(i / 4) * 62; },
    draw(ctx) {
      const bg = ctx.createLinearGradient(0, 0, 0, U.H);
      bg.addColorStop(0, "#1b0d3a"); bg.addColorStop(1, "#5a1420");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, U.W, U.H);
      // moving stripes
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      for (let i = -2; i < 14; i++) ctx.fillRect(((i * 60 + this.t) % 760) - 60, 0, 24, U.H);
      D.text(ctx, "CHOOSE YOUR FIGHTER", U.W / 2, 10, 14, "#ffd23f", "center", true);
      // big portraits
      const sides = this.vs ? [0, 1] : [0];
      for (const n of sides) {
        const d = KC.ROSTER[this.cur[n]];
        const P = KC.DATA.portraits[d.id].body;
        const sc = 0.84;
        const x = n === 0 ? 12 : U.W - 12 - P.w * sc;
        portrait(ctx, d.id, "body", x, 40, n === 1, sc);
        D.text(ctx, d.name, n === 0 ? 16 : U.W - 16, 300, 14, "#fff", n === 0 ? "left" : "right", true);
        D.text(ctx, d.country, n === 0 ? 16 : U.W - 16, 320, 8, "#ffd23f", n === 0 ? "left" : "right", true);
        if (this.done[n]) D.text(ctx, "READY!", n === 0 ? 16 : U.W - 16, 280, 10, "#7fff8a", n === 0 ? "left" : "right", true);
      }
      if (!this.vs) {
        const d = KC.ROSTER[this.cur[0]];
        D.panel(ctx, 300, 50, 320, 120, 0.7);
        D.text(ctx, d.name, 316, 64, 14, "#ffd23f", "left", true);
        d.bio.forEach((l, i) => D.text(ctx, l, 316, 90 + i * 14, 7, "#e8e0f0", "left"));
        D.text(ctx, "S1 " + d.s1.name + "   S2 " + d.s2.name, 316, 142, 7, "#7fd8ff", "left");
        D.text(ctx, "STAGE: " + KC.STAGES[d.stage].name, 316, 154, 7, "#a898c0", "left");
      }
      // slots
      for (let i = 0; i < KC.ROSTER.length; i++) {
        const x = this.slotX(i), y = this.slotY(i);
        ctx.fillStyle = "#120a20"; ctx.fillRect(x - 2, y - 2, 60, 60);
        const P = KC.DATA.portraits[KC.ROSTER[i].id].bust;
        ctx.drawImage(KC.Assets.img.portraits, P.x, P.y, P.w, Math.min(P.h, 96), x, y, 56, 56 * Math.min(P.h, 96) / 96);
        for (const n of sides) if (this.cur[n] === i) {
          const on = !this.done[n] && blink(this.t, 8) || this.done[n];
          ctx.strokeStyle = n === 0 ? (on ? "#ff3b3b" : "#a01818") : (on ? "#3b8bff" : "#1840a0");
          ctx.lineWidth = 3; ctx.strokeRect(x - 1 + n * 3, y - 1 + n * 3, 58 - n * 6, 58 - n * 6);
          D.text(ctx, n === 0 ? "1P" : "2P", x + (n === 0 ? 2 : 38), y + 46, 8, n === 0 ? "#ff5a5a" : "#5aa0ff", "left", true);
        }
      }
      D.text(ctx, String(Math.ceil(this.time / 60)).padStart(2, "0"), U.W / 2, 34, 12, "#fff", "center", true);
      if (this.vs) D.text(ctx, "P2: ARROWS + NUMPAD OR 2ND GAMEPAD", U.W / 2, 350, 7, "#a898c0", "center");
    },
  };

  /* ---------- arcade ladder ---------- */
  const Arcade = (KC.Arcade = {
    start(def) {
      this.player = def;
      const others = U.shuffle(KC.ROSTER.filter((r) => r !== def));
      this.ladder = others.map((d) => ({ def: d, pal: "", stage: d.stage }));
      this.ladder.push({ def, pal: "_shadow", stage: def.stage, shadow: true });
      this.stage = 0; this.score = 0; this.continues = 0;
      setState("ladder");
    },
    current() { return this.ladder[this.stage]; },
    nextMatch() {
      const opp = this.current();
      Game.match = { def1: this.player, def2: opp.def, pal1: "", pal2: opp.pal || (opp.def === this.player ? "_alt" : ""), stage: opp.stage, mode: "arcade", shadow: opp.shadow };
      setState("vs");
    },
  });
  States.ladder = {
    enter() { this.t = 0; },
    update() {
      this.t++;
      if (this.t === 30 && Arcade.current().shadow) KC.Audio.voice("ann_shadow");
      if (this.t > 150 || this.t > 30 && I.confirm()) Arcade.nextMatch();
    },
    draw(ctx) {
      ctx.fillStyle = "#0e0820"; ctx.fillRect(0, 0, U.W, U.H);
      D.text(ctx, Arcade.current().shadow ? "FINAL BATTLE" : "STAGE " + (Arcade.stage + 1), U.W / 2, 30, 18, "#ffd23f", "center", true);
      const n = Arcade.ladder.length;
      for (let i = 0; i < n; i++) {
        const L = Arcade.ladder[i];
        const S = 64, G = 74;
        const x = Math.round(U.W / 2 - (n * G) / 2 + i * G + (G - S) / 2), y = 120;
        ctx.fillStyle = i === Arcade.stage ? "#ffd23f" : "#2a2040"; ctx.fillRect(x - 3, y - 3, S + 6, S + 6);
        const P = KC.DATA.portraits[L.def.id].bust;
        if (L.shadow) { ctx.fillStyle = "#1a0820"; ctx.fillRect(x, y, S, S); ctx.globalAlpha = 0.35; }
        ctx.drawImage(KC.Assets.img.portraits, P.x, P.y, P.w, Math.min(P.h, 96), x, y, S, S * Math.min(P.h, 96) / 96);
        ctx.globalAlpha = 1;
        if (L.shadow) D.text(ctx, "?", x + S / 2, y + 20, 22, "#c040ff", "center", true);
        if (i < Arcade.stage) { ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(x, y, S, S); D.text(ctx, "WIN", x + S / 2, y + 26, 10, "#ff4a3a", "center", true); }
        D.text(ctx, L.shadow ? "SHADOW" : L.def.name, x + S / 2, y + S + 10, 6, "#e8e0f0", "center");
      }
      const st = KC.STAGES[Arcade.current().stage];
      D.text(ctx, st.name + " - " + st.place.toUpperCase(), U.W / 2, 250, 9, "#a898c0", "center");
      D.text(ctx, "SCORE " + U.fmt(Arcade.score), U.W / 2, 290, 10, "#fff", "center", true);
    },
  };

  /* ---------- VS screen ---------- */
  States.vs = {
    enter() { this.t = 0; const m = Game.match; KC.Audio.musicStop(); setTimeout(() => KC.Audio.voice("ann_" + m.def1.id), 300); setTimeout(() => KC.Audio.voice("ann_" + m.def2.id), 1300); },
    update() { this.t++; if (this.t > 170 || this.t > 40 && I.confirm()) setState("fight"); },
    draw(ctx) {
      const m = Game.match;
      ctx.fillStyle = "#08040f"; ctx.fillRect(0, 0, U.W, U.H);
      ctx.fillStyle = "#5a1010"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(360, 0); ctx.lineTo(280, U.H); ctx.lineTo(0, U.H); ctx.fill();
      ctx.fillStyle = "#10205a"; ctx.beginPath(); ctx.moveTo(360, 0); ctx.lineTo(U.W, 0); ctx.lineTo(U.W, U.H); ctx.lineTo(280, U.H); ctx.fill();
      const k = Math.min(1, this.t / 24), e = 1 - Math.pow(1 - k, 3);
      const P1 = KC.DATA.portraits[m.def1.id].body, P2 = KC.DATA.portraits[m.def2.id].body;
      portrait(ctx, m.def1.id, "body", U.lerp(-P1.w, 30, e), 60, false);
      if (m.shadow) { ctx.save(); ctx.globalCompositeOperation = "source-over"; }
      portrait(ctx, m.def2.id, "body", U.lerp(U.W, U.W - 30 - P2.w, e), 60, true);
      if (m.shadow) {
        ctx.restore();
        ctx.fillStyle = "rgba(60,0,90,0.7)"; ctx.fillRect(U.W - 30 - P2.w, 60, P2.w, P2.h);
      }
      if (this.t > 20) {
        const s = Math.max(1, 3 - (this.t - 20) / 6);
        D.text(ctx, "VS", U.W / 2 - 40 * 0 + 0, 140 - 12 * s, Math.round(36 * s), "#ffd23f", "center", true);
      }
      D.text(ctx, m.def1.name, 30, 320, 16, "#fff", "left", true);
      D.text(ctx, m.shadow ? "SHADOW " + m.def2.name : m.def2.name, U.W - 30, 320, 16, "#fff", "right", true);
      const st = KC.STAGES[m.stage];
      D.text(ctx, st.name, U.W / 2, 22, 9, "#a898c0", "center");
    },
  };

  /* ---------- the fight ---------- */
  States.fight = {
    enter() {
      const m = Game.match;
      const vs = m.mode === "versus";
      const p1 = KC.Input.players[0], p2 = KC.Input.players[1];
      const human = (P) => () => ({ h: P.h, held: P.held, pressed: P.pressed });
      const level = m.shadow ? 3 : U.clamp(S.difficulty + (Arcade.stage >= 2 ? 1 : 0) - (Arcade.stage === 0 && S.difficulty > 0 ? 1 : 0), 0, 2);
      this.fight = new KC.Fight({
        def1: m.def1, def2: m.def2, pal1: m.pal1, pal2: m.pal2, stage: m.stage, mode: m.mode,
        ctrl1: human(p1), ctrl2: vs ? human(p2) : KC.makeCPU(level),
        toWin: S.rounds, timer: S.timer, showScore: true,
        score: vs ? [0, 0] : [Arcade.score, 0],
        onEnd: (r) => this.onEnd(r),
      });
      KC.currentFight = this.fight;
      this.menu = false; this.msel = 0; this.endT = 0;
    },
    onEnd(r) {
      const m = Game.match;
      this.result = r; this.endT = 1;
      if (m.mode === "arcade") {
        Arcade.score = r.score[0];
        if (Arcade.score > Game.hiscore) { Game.hiscore = Arcade.score; KC.Store.set("hiscore", Game.hiscore); }
        if (r.winner === 0) KC.Audio.voice("ann_youwin");
        else KC.Audio.voice("ann_youlose");
      }
    },
    pause(on) { this.menu = on; this.fight.paused = on; if (on) { this.msel = 0; this.showMoves = false; } },
    update(dt) {
      const F = this.fight;
      if (this.endT) {
        this.endT++;
        F.update();
        if (this.endT > 140 || this.endT > 40 && I.confirm()) {
          const m = Game.match, r = this.result;
          if (m.mode === "versus") setState("select");
          else if (r.winner === 0) {
            Arcade.stage++;
            if (Arcade.stage >= Arcade.ladder.length) setState("ending"); else setState("ladder");
          } else setState("continue");
        }
        return;
      }
      // START (Enter, too) opens the menu; in the menu it confirms like the other buttons, on RESUME it closes it again
      if (I.key("Escape") || I.key("KeyP") || !this.menu && I.players.some((p) => p.pressed.start) || I.touchPause) { this.pause(!this.menu); KC.Audio.sfx("cursor"); return; }
      if (this.menu) {
        const items = ["RESUME", "MOVE LIST", "QUIT"];
        this.msel = menuNav(dt, items.length, this.msel);
        const pk = pointerPick(items, U.W / 2, 150, 20);
        if (pk >= 0) this.msel = pk;
        if (I.confirm() || pk >= 0 && I.pointer.clicked) {
          const it = items[this.msel];
          if (it === "RESUME") this.pause(false);
          else if (it === "MOVE LIST") { this.showMoves = !this.showMoves; }
          else { this.pause(false); KC.Audio.musicStop(); setState("title"); }
        }
        return;
      }
      F.update();
    },
    draw(ctx) {
      this.fight.draw(ctx);
      if (this.endT > 20 && this.result) {
        const m = Game.match, r = this.result;
        let s = r.winner < 0 ? "DRAW" : m.mode === "versus" ? (r.winner === 0 ? "1P" : "2P") + " WINS" : r.winner === 0 ? "YOU WIN" : "YOU LOSE";
        D.text(ctx, s, U.W / 2, 118, 30, r.winner === 0 || m.mode === "versus" ? "#ffd23f" : "#ff4a3a", "center", true);
        const w = r.winner >= 0 ? this.fight.f[r.winner] : null;
        if (w && this.endT > 40) {
          D.panel(ctx, U.W / 2 - 200, 268, 400, 44, 0.75);
          D.text(ctx, '"' + w.def.quote + '"', U.W / 2, 284, 8, "#fff", "center");
        }
      }
      if (this.menu) {
        ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, U.W, U.H);
        if (this.showMoves) drawMoves(ctx, Game.match.def1, 70);
        else {
          D.panel(ctx, U.W / 2 - 100, 126, 200, 86);
          D.text(ctx, "PAUSE", U.W / 2, 108, 14, "#ffd23f", "center", true);
          menu(ctx, ["RESUME", "MOVE LIST", "QUIT"], this.msel, U.W / 2, 150, 20, 10);
        }
      }
    },
  };

  function drawMoves(ctx, d, y) {
    D.panel(ctx, 64, y - 10, 512, 210);
    D.text(ctx, d.name + " - MOVE LIST", U.W / 2, y + 4, 11, "#ffd23f", "center", true);
    const rows = [
      [d.s1.name, "DOWN, DOWN-FWD, FWD + PUNCH   (or S1)"],
      [d.s2.name, "DOWN, DOWN-FWD, FWD + KICK    (or S2)"],
      ["THROW", "FWD or BACK + HEAVY PUNCH, close"],
      ["SWEEP", "DOWN + HEAVY KICK"],
      ["BLOCK", "hold BACK  (crouch for low attacks)"],
      ["CANCEL", "light attack that hits -> special"],
    ];
    rows.forEach((r, i) => {
      D.text(ctx, r[0], 84, y + 32 + i * 22, 9, "#7fd8ff", "left");
      D.text(ctx, r[1], 214, y + 33 + i * 22, 8, "#e8e0f0", "left");
    });
    D.text(ctx, "PRESS ESC TO RESUME", U.W / 2, y + 176, 8, "#a898c0", "center");
  }

  /* ---------- continue / game over ---------- */
  States.continue = {
    enter() { this.t = 0; this.n = 9; KC.Audio.musicStop(); setTimeout(() => KC.Audio.voice("ann_continue"), 300); },
    update() {
      this.t++;
      if (this.n >= 0 && this.t % 60 === 0) { this.n--; if (this.n >= 0) KC.Audio.sfx("tick"); }
      if (this.n >= 0 && (I.confirm() || I.pointer && I.pointer.clicked)) {
        Arcade.continues++; Arcade.score = 0; KC.Audio.sfx("select");
        setState("ladder");
        return;
      }
      if (this.n < 0) {
        if (!this.over) { this.over = this.t; KC.Audio.voice("ann_gameover"); }
        if (this.t - this.over > 180 || this.t - this.over > 40 && I.confirm()) { this.over = 0; setState("title"); }
      }
    },
    draw(ctx) {
      ctx.fillStyle = "#08040c"; ctx.fillRect(0, 0, U.W, U.H);
      const d = Arcade.player;
      ctx.globalAlpha = 0.6;
      portrait(ctx, d.id, "body", U.W / 2 - KC.DATA.portraits[d.id].body.w / 2, 70, false);
      ctx.globalAlpha = 1;
      if (this.n >= 0) {
        D.text(ctx, "CONTINUE?", U.W / 2, 30, 20, "#ffd23f", "center", true);
        D.text(ctx, String(this.n), U.W / 2, 150, 60, "#ff4a3a", "center", true);
        D.text(ctx, "PRESS START", U.W / 2, 330, 10, "#fff", "center", true);
      } else D.text(ctx, "GAME OVER", U.W / 2, 150, 30, "#ff4a3a", "center", true);
    },
  };

  /* ---------- ending ---------- */
  States.ending = {
    enter() { this.t = 0; KC.Audio.music("mus_title"); setTimeout(() => KC.Audio.voice("ann_champion"), 400); setTimeout(() => KC.Audio.voice(Arcade.player.id + "_win", 0), 3000);
      if (Arcade.score > Game.hiscore) { Game.hiscore = Arcade.score; KC.Store.set("hiscore", Game.hiscore); }
      const beaten = KC.Store.get("champions", []); if (!beaten.includes(Arcade.player.id)) { beaten.push(Arcade.player.id); KC.Store.set("champions", beaten); }
    },
    update() { this.t++; if (this.t > 120 && I.confirm()) setState("title"); },
    draw(ctx) {
      ctx.drawImage(KC.Assets.img.title, 0, 0);
      ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, 0, U.W, U.H);
      const d = Arcade.player;
      D.text(ctx, "CONGRATULATIONS!", U.W / 2, 30, 18, "#ffd23f", "center", true);
      D.text(ctx, d.name + " WINS THE KUMITE CROWN", U.W / 2, 70, 11, "#fff", "center", true);
      D.panel(ctx, 100, 210, 440, 110, 0.8);
      D.text(ctx, '"' + d.quote + '"', U.W / 2, 226, 8, "#fff", "center");
      D.text(ctx, "FINAL SCORE  " + U.fmt(Arcade.score), U.W / 2, 254, 11, "#ffd23f", "center", true);
      D.text(ctx, "CONTINUES USED  " + Arcade.continues, U.W / 2, 276, 8, "#e8e0f0", "center");
      const champs = KC.Store.get("champions", []);
      D.text(ctx, "CHAMPIONS: " + KC.ROSTER.map((r) => (champs.includes(r.id) ? r.name : "???")).join("  "), U.W / 2, 298, 7, "#a898c0", "center");
      if (this.t > 120 && blink(this.t)) D.text(ctx, "PRESS START", U.W / 2, 334, 9, "#fff", "center", true);
    },
  };

  /* ---------- options ---------- */
  const DIFF = ["EASY", "NORMAL", "HARD"];
  States.options = {
    enter() { this.sel = 0; },
    items() {
      return [
        ["DIFFICULTY", DIFF[S.difficulty]], ["ROUNDS TO WIN", String(S.rounds)], ["TIMER", S.timer ? "ON" : "OFF"],
        ["MUSIC", "|".repeat(S.music) || "OFF"], ["EFFECTS", "|".repeat(S.sfx) || "OFF"], ["VOICES", "|".repeat(S.voice) || "OFF"],
        ["SCREEN SHAKE", S.shake ? "ON" : "OFF"], ["SCANLINES", S.scanlines ? "ON" : "OFF"], ["BACK", ""],
      ];
    },
    change(i, d) {
      if (i === 0) S.difficulty = (S.difficulty + d + 3) % 3;
      if (i === 1) S.rounds = U.clamp(S.rounds + d, 1, 3);
      if (i === 2) S.timer = !S.timer;
      if (i === 3) S.music = U.clamp(S.music + d, 0, 10);
      if (i === 4) S.sfx = U.clamp(S.sfx + d, 0, 10);
      if (i === 5) S.voice = U.clamp(S.voice + d, 0, 10);
      if (i === 6) S.shake = !S.shake;
      if (i === 7) S.scanlines = !S.scanlines;
      S.save(); KC.Audio.updateVolumes();
      if (i === 4) KC.Audio.sfx("hp"); if (i === 5) KC.Audio.voice("ann_fight");
    },
    update(dt) {
      const it = this.items();
      const d = I.menuDir(dt);
      if (d === "up") { this.sel = (this.sel + it.length - 1) % it.length; KC.Audio.sfx("cursor", 0.6); }
      if (d === "down") { this.sel = (this.sel + 1) % it.length; KC.Audio.sfx("cursor", 0.6); }
      if (d === "left") this.change(this.sel, -1);
      if (d === "right") this.change(this.sel, 1);
      const p = I.pointer;
      if (p && (p.clicked || p.moved)) for (let i = 0; i < it.length; i++) if (p.y >= 70 + i * 26 - 4 && p.y < 70 + i * 26 + 18 && Math.abs(p.x - U.W / 2) < 230) {
        this.sel = i;
        if (p.clicked) { if (i === it.length - 1) { setState("title"); return; } this.change(i, p.x > U.W / 2 + 40 ? 1 : p.x > U.W / 2 ? 1 : -1); }
      }
      if (I.confirm()) { if (this.sel === it.length - 1) setState("title"); else this.change(this.sel, 1); }
      if (I.cancel()) setState("title");
    },
    draw(ctx) {
      ctx.drawImage(KC.Assets.img.title, 0, 0);
      ctx.fillStyle = "rgba(8,4,20,0.82)"; ctx.fillRect(0, 0, U.W, U.H);
      D.text(ctx, "OPTIONS", U.W / 2, 24, 16, "#ffd23f", "center", true);
      this.items().forEach((r, i) => {
        const on = i === this.sel;
        D.text(ctx, r[0], U.W / 2 - 200, 70 + i * 26, 10, on ? "#ffd23f" : "#e8e0f0", "left", on);
        D.text(ctx, r[1], U.W / 2 + 60, 70 + i * 26, 10, on ? "#ffd23f" : "#9fd8ff", "left", on);
      });
      D.text(ctx, "LEFT / RIGHT TO CHANGE", U.W / 2, 334, 7, "#a898c0", "center");
    },
  };

  /* ---------- how to play ---------- */
  States.help = {
    enter() { this.page = 0; },
    pages() { return 1 + Math.ceil(KC.ROSTER.length / 4); },
    update(dt) {
      const d = I.menuDir(dt), P = this.pages();
      if (d === "left") this.page = (this.page + P - 1) % P;
      if (d === "right") this.page = (this.page + 1) % P;
      if (I.confirm() || I.pointer && I.pointer.clicked) { if (this.page < P - 1) this.page++; else setState("title"); }
      if (I.cancel()) setState("title");
    },
    draw(ctx) {
      ctx.drawImage(KC.Assets.img.title, 0, 0);
      ctx.fillStyle = "rgba(8,4,20,0.86)"; ctx.fillRect(0, 0, U.W, U.H);
      D.text(ctx, "HOW TO PLAY  " + (this.page + 1) + "/" + this.pages(), U.W / 2, 16, 13, "#ffd23f", "center", true);
      if (this.page === 0) {
        const rows = [
          ["", "PLAYER 1", "PLAYER 2", "GAMEPAD"],
          ["MOVE", "WASD / ARROWS", "ARROWS", "STICK / D-PAD"],
          ["LIGHT PUNCH", "U  (Z)", "NUM 4  (,)", "X"],
          ["HEAVY PUNCH", "I  (X)", "NUM 5  (.)", "Y"],
          ["LIGHT KICK", "J  (C)", "NUM 1  (M)", "A"],
          ["HEAVY KICK", "K  (V)", "NUM 2  (N)", "B"],
          ["SPECIAL 1", "O", "NUM 6  (/)", "LB / LT"],
          ["SPECIAL 2", "L", "NUM 3  (B)", "RB / RT"],
          ["PAUSE", "ESC / ENTER", "", "START"],
        ];
        // the pixel font is 1 em wide per character: 13 characters at 10 px fit every column
        const cols = [24, 156, 306, 440];
        rows.forEach((r, i) => {
          const y = 40 + i * 22;
          D.text(ctx, r[0], cols[0], y, 10, "#7fd8ff", "left");
          for (let k = 1; k < 4; k++) D.text(ctx, r[k], cols[k], y, 10, i ? "#fff" : "#ffd23f", "left");
        });
        const notes = [
          ["HOLD BACK TO BLOCK. CROUCH TO BLOCK LOW ATTACKS,", "#e8e0f0"],
          ["STAND TO BLOCK JUMP ATTACKS.", "#e8e0f0"],
          ["ONE PLAYER: ARROWS AND Z X C V ALSO WORK.", "#e8e0f0"],
          ["TOUCH: STICK LEFT, BUTTONS RIGHT.", "#b8acd0"],
          ["F FULLSCREEN   M SOUND", "#b8acd0"],
        ];
        notes.forEach((n, i) => D.text(ctx, n[0], U.W / 2, 246 + i * 18 + (i >= 2 ? 6 : 0), 9, n[1], "center"));
      } else {
        KC.ROSTER.slice((this.page - 1) * 4, this.page * 4).forEach((d, i) => {
          const y = 40 + i * 72;
          const P = KC.DATA.portraits[d.id].bust;
          ctx.drawImage(KC.Assets.img.portraits, P.x, P.y, P.w, Math.min(P.h, 96), 18, y, 56, 56 * Math.min(P.h, 96) / 96);
          D.text(ctx, d.name + "  (" + d.country + ")", 86, y, 12, "#ffd23f", "left", true);
          D.text(ctx, "QCF+P  " + d.s1.name, 86, y + 19, 10, "#fff", "left");
          D.text(ctx, "QCF+K  " + d.s2.name, 86, y + 33, 10, "#fff", "left");
          D.text(ctx, d.desc, 86, y + 48, 9, "#c8bce0", "left");
        });
        D.text(ctx, "QCF = DOWN, DOWN-FORWARD, FORWARD", U.W / 2, 334, 10, "#7fd8ff", "center");
      }
    },
  };
})(window.KC);
