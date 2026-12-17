/* HELIX DIVER: the ending – the transmitter dies, MERIDIAN races home, Ada wakes up, the nanites of the world go quiet,
   and the credits roll with everyone who was there. Fire skips to the next scene. */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G, States } = XA;
  const A = XA.Audio, I = XA.Input;
  const W = U.W, H = U.H, TAU = U.TAU;
  const FONT = "Orbitron, 'Arial Black', Arial, sans-serif", BODY = "Rajdhani, 'Segoe UI', Arial, sans-serif";

  function lines(ctx, s, w) {
    const out = []; let line = "";
    for (const word of s.split(" ")) { const t = line ? line + " " + word : word; if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
    if (line) out.push(line);
    return out;
  }
  // a caption at the foot of the picture, typed out
  function caption(ctx, s, t, y = H - 112) {
    ctx.font = `600 26px ${BODY}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const n = Math.floor(t * 55), ls = lines(ctx, s, 960);
    let left = n;
    ls.forEach((l, i) => {
      if (left <= 0) return;
      const part = l.slice(0, left); left -= l.length + 1;
      ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillText(part, W / 2 + 2, y + i * 34 + 2);
      ctx.fillStyle = "#f2f6ff"; ctx.fillText(part, W / 2, y + i * 34);
    });
  }
  // a still picture with a slow drift and zoom
  function still(ctx, key, t, dur, panX = 30, zoom = 0.06) {
    const im = Gfx.bg && Gfx.bg[key];
    if (!im) { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); return; }
    const u = Math.min(1, t / dur), z = 1.04 + zoom * u;
    ctx.save(); ctx.translate(W / 2 - panX / 2 + panX * u, H / 2); ctx.scale(z, z);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -W / 2, -H / 2, W, H); ctx.imageSmoothingEnabled = true;
    ctx.restore();
  }
  function bars(ctx, k = 1) { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, 46 * k); ctx.fillRect(0, H - 46 * k, W, 46 * k); }

  // the flight home through the bloodstream, drawn with the game's own layers
  const flight = { camX: 0, terr: null };
  function drawFlight(ctx, t, dt) {
    const th = Gfx.THEMES.blood;
    if (!flight.terr) flight.terr = G.makeTerrain({ seed: 11, floor: { base: 660, amp: 60, scale: 460 }, ceil: { base: 70, amp: 50, scale: 420 } });
    flight.camX += 900 * dt;
    Gfx.drawBackground(ctx, th, flight.camX, t * 3);
    Gfx.drawTerrain(ctx, th, flight.camX, flight.terr, t);
    // speed lines and the sub
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) { const y = (i * 97) % (H - 160) + 80, x = W - ((t * 1800 + i * 263) % (W + 300)); ctx.fillStyle = "rgba(255,200,200,0.12)"; ctx.fillRect(x, y, 160, 2); }
    ctx.globalCompositeOperation = "source-over";
    const sx = W * 0.42 + Math.sin(t * 1.3) * 40, sy = H / 2 + Math.sin(t * 2.1) * 70;
    ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "90,200,255", sx - 50, sy, 40, 0.6); ctx.globalCompositeOperation = "source-over";
    Gfx.draw(ctx, "ship", sx, sy, Math.cos(t * 2.1) * 0.12, 1.4);
    Gfx.drawOverlay(ctx, th, flight.camX, t);
    // the shrink field running out
    const left = Math.max(0, 540 - t * 7);
    ctx.font = `900 30px ${FONT}`; ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillStyle = Math.floor(t * 3) % 2 ? "#ffd0d0" : "#ff6060";
    ctx.fillText(`SHRINK FIELD  ${String(Math.floor(left / 60)).padStart(2, "0")}:${String(Math.floor(left % 60)).padStart(2, "0")}`, W - 40, 60);
  }

  // the credits: the people, the sub, and every boss
  const CREDITS = [
    ["logo"], ["sub", "T H E   W A R   W I T H I N"], ["gap"],
    ["head", "STARRING"], ["line", "Dr. Ada Lindqvist", "inventor of HELIX"], ["line", "Dr. Mira Okafor", "mission control"], ["line", "MERIDIAN", "the smallest submarine ever built"], ["gap"],
    ["head", "AND THE SWARM"],
    ["boss", "clotCore", "The Clotmother", "bloodstream"], ["boss", "pace_open", "The Pacemaker", "heart"], ["boss", "bel_body", "The Bellows", "lungs"],
    ["boss", "sw_body", "The Scar Weaver", "liver"], ["boss", "g_core", "The Biofilm", "gut"], ["boss", "tri_t", "The Tribunal", "lymph node"],
    ["boss", "forge_core", "The Forge", "bone marrow"], ["boss", "tx_eye", "Patch Zero", "brain stem"], ["gap"],
    ["head", "HELIX DIVER"], ["line", "A new take on D.N.A. Warrior (1989)", ""], ["line", "wagiminator.github.io", "CC-BY-SA 3.0"], ["gap"], ["gap"],
    ["big", "THANK YOU FOR PLAYING"], ["gap"], ["gap"], ["end", "THE END"],
  ];
  const ROWH = { logo: 150, sub: 60, gap: 60, head: 70, line: 64, boss: 110, big: 80, end: 0 };
  const creditsLen = CREDITS.reduce((a, c) => a + ROWH[c[0]], 0);
  function drawCredits(ctx, t) {
    const bg = Gfx.bg && Gfx.bg.title;
    if (bg) { ctx.imageSmoothingEnabled = false; ctx.drawImage(bg, 0, 0, W, H); ctx.imageSmoothingEnabled = true; }
    ctx.fillStyle = "rgba(6,0,10,0.78)"; ctx.fillRect(0, 0, W, H);
    const speed = 62, stopAt = creditsLen - H / 2 + 20;
    const scroll = Math.min(t * speed, stopAt);
    let y = H + 40 - scroll;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const c of CREDITS) {
      const h = ROWH[c[0]];
      if (y > -160 && y < H + 160) {
        switch (c[0]) {
          case "logo": if (Gfx.spr.logo) Gfx.draw(ctx, "logo", W / 2, y + 60, 0, 0.9); break;
          case "sub": ctx.font = `700 20px ${FONT}`; ctx.fillStyle = "rgba(150,240,255,0.95)"; ctx.fillText(c[1], W / 2, y); break;
          case "head": ctx.font = `900 26px ${FONT}`; ctx.fillStyle = "#ffd27a"; ctx.fillText(c[1], W / 2, y); break;
          case "line": ctx.font = `700 28px ${BODY}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[1], W / 2, y - 10); ctx.font = `600 19px ${BODY}`; ctx.fillStyle = "rgba(200,220,240,0.85)"; ctx.fillText(c[2], W / 2, y + 16); break;
          case "boss": {
            const im = Gfx.spr[c[1]];
            if (im) { const s = Math.min(90 / im.h, 150 / im.w); Gfx.draw(ctx, c[1], W / 2 - 150, y, 0, s); }
            ctx.textAlign = "left"; ctx.font = `700 28px ${BODY}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[2], W / 2 - 60, y - 10);
            ctx.font = `600 19px ${BODY}`; ctx.fillStyle = "rgba(255,190,190,0.85)"; ctx.fillText(c[3], W / 2 - 60, y + 16); ctx.textAlign = "center"; break;
          }
          case "big": ctx.font = `900 40px ${FONT}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[1], W / 2, y); break;
          case "end": ctx.font = `900 64px ${FONT}`; ctx.fillStyle = "#ffffff"; ctx.shadowColor = "rgba(255,80,100,0.9)"; ctx.shadowBlur = 30; ctx.fillText(c[1], W / 2, y); ctx.shadowBlur = 0; break;
        }
      }
      y += h;
    }
    return scroll >= stopAt;
  }

  // the scenes: a picture or a scene drawn in the game, captions, and the voices of the people in the lab
  const SCENES = [
    { key: "end1", dur: 10, text: "The transmitter breaks apart. For one long moment Ada's brain stem lights up like a night sky full of fireworks – then Patch Zero falls silent." },
    { flight: true, dur: 9, text: "Nine minutes of shrink field left. MERIDIAN races back down through the vessels – faster than the blood." },
    {
      key: "end2", dur: 19, pan: -30,
      lines: [[0.8, "e_ok1", "Dr. Okafor: \"Ada? Ada, can you hear me?\""], [4.6, "e_ada", "Ada: \"Mira... I had the strangest dream. Something was swimming in my blood.\""], [11.2, "e_ok2", "Dr. Okafor: \"It wasn't a dream. Rest now – someone very small saved the world tonight.\""]],
    },
    { key: "end3", dur: 11, text: "Across the world, millions of HELIX nanites go quiet for a heartbeat – and then go back to work, mending, as they were made to." },
    { credits: true, dur: 999 },
  ];

  States.ending = {
    t: 0, i: 0, fade: 0,
    enter() {
      this.i = 0; this.t = 0; this.done = false; flight.camX = 0;
      A.playSong("ending"); XA.Main.setCursor(false); Fx.clear();
      this.start();
    },
    start() { this.t = 0; this.said = {}; },
    next() {
      if (this.i >= SCENES.length - 1) { XA.Main.setState("victory"); return; }
      this.i++; this.start();
    },
    input() {
      if (this.t > 0.8 && (I.hit("confirm") || I.mouse.clicked)) {
        if (SCENES[this.i].credits && !this.done) { this.t = 9999; return; }
        this.next();
      }
    },
    update(dt) {
      this.t += dt; this.dt = dt;
      const s = SCENES[this.i];
      if (s.lines) for (const [at, key] of s.lines) if (this.t >= at && !this.said[key]) { this.said[key] = true; A.voice(key); }
      if (!s.credits && this.t > s.dur) this.next();
      if (s.credits && this.done && this.t > this.doneT + 6) XA.Main.setState("victory");
    },
    draw(ctx) {
      const s = SCENES[this.i], t = this.t;
      if (s.flight) drawFlight(ctx, t, this.dt || 0);
      else if (s.credits) { const end = drawCredits(ctx, Math.min(t, 1e4)); if (end && !this.done) { this.done = true; this.doneT = t; } }
      else still(ctx, s.key, t, s.dur, s.pan ?? 30);
      if (!s.credits) {
        bars(ctx);
        if (s.text) caption(ctx, s.text, t - 0.6);
        if (s.lines) {
          // the latest line that has been spoken stays as a subtitle
          let cur = null; for (const l of s.lines) if (t >= l[0]) cur = l;
          if (cur) caption(ctx, cur[2], t - cur[0], H - 112);
        }
      }
      // fade in and out of every scene
      const a = Math.max(0, 1 - t / 0.8, s.credits ? 0 : (t - (s.dur - 0.8)) / 0.8);
      if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; ctx.fillRect(0, 0, W, H); }
      if (t > 1.5 && Math.floor(t * 2) % 2 && !s.credits) { ctx.font = `600 16px ${BODY}`; ctx.textAlign = "right"; ctx.fillStyle = "rgba(220,230,240,0.5)"; ctx.fillText("Fire to skip", W - 30, H - 22); }
    },
  };
})(window.XA);
