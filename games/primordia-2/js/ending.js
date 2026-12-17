/* PRIMORDIA 2: the ending – the Astral Seed bursts, the time fighter races home through every age,
   the Chronos Institute welcomes the pilot back, Krix counts his gold, life takes its own course again,
   and the credits roll with every boss. Fire skips to the next scene. */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G, States } = XA;
  const A = XA.Audio, I = XA.Input;
  const W = U.W, H = U.H;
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
    let left = Math.floor(t * 55);
    lines(ctx, s, 960).forEach((l, i) => {
      if (left <= 0) return;
      const part = l.slice(0, left); left -= l.length + 1;
      ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillText(part, W / 2 + 2, y + i * 34 + 2);
      ctx.fillStyle = "#fff6ea"; ctx.fillText(part, W / 2, y + i * 34);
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
  function bars(ctx) { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, 46); ctx.fillRect(0, H - 46, W, 46); }

  // the race home through the closing rift: down through every age, drawn with the game's own layers
  const ROUTE = ["star", "machine", "ember", "ice", "core", "spore", "fossil", "ocean"];
  const FLIGHT = 11;
  const flight = { dist: 0, walls: null };
  function drawFlight(ctx, t, dt) {
    if (!flight.walls) flight.walls = G.makeWalls({ seed: 41, walls: { base: 40, amp: 110, scale: 480 } });
    flight.dist += 1300 * dt;
    const seg = FLIGHT / ROUTE.length, i = Math.min(ROUTE.length - 1, Math.floor(t / seg)), u = (t - i * seg) / seg;
    const k = W / G.PW;
    ctx.save(); ctx.scale(k, k); ctx.translate(0, -(k * H - H) / 2 / k);
    Gfx.drawBackground(ctx, ROUTE[i], flight.dist, t);
    Gfx.drawWalls(ctx, ROUTE[i], flight.dist, flight.walls, t);
    ctx.restore();
    // streaks of light rushing past
    ctx.globalCompositeOperation = "lighter";
    for (let n = 0; n < 30; n++) {
      const x = (n * 137) % (W - 200) + 100, y = ((t * 2100 + n * 211) % (H + 300)) - 200;
      ctx.fillStyle = "rgba(255,230,190,0.13)"; ctx.fillRect(x, y, 2, 180);
    }
    const sx = W / 2 + Math.sin(t * 1.3) * 90, sy = H * 0.56 + Math.sin(t * 2.1) * 40;
    Gfx.glowAt(ctx, "255,170,80", sx, sy + 50, 46, 0.7);
    ctx.globalCompositeOperation = "source-over";
    Gfx.draw(ctx, "ship", sx, sy, Math.cos(t * 1.3) * 0.12, 1.6);
    // a flash of light between two ages
    const edge = Math.min(u, 1 - u) * seg;
    if (edge < 0.22 && t > 0.3 && t < FLIGHT - 0.3) { ctx.fillStyle = `rgba(255,240,220,${(0.22 - edge) / 0.22 * 0.55})`; ctx.fillRect(0, 0, W, H); }
    // the rift closing
    const left = Math.max(0, Math.round(100 * (1 - Math.min(1, t / (FLIGHT - 0.6)))));
    ctx.font = `900 30px ${FONT}`; ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillStyle = Math.floor(t * 3) % 2 ? "#ffe0b0" : "#ff8a40";
    ctx.fillText(`RIFT OPEN  ${left} %`, W - 40, 60);
  }

  // the credits: the ship, the people, and every boss
  const CREDITS = [
    ["logo"], ["sub", "T H E   S E C O N D   E V O L U T I O N"], ["gap"],
    ["head", "STARRING"],
    ["ship", "ship", "The time fighter", "last of its kind"],
    ["line", "Krix", "trader of all ages"], ["line", "Professor Hal Voss", "Chronos Institute"], ["gap"],
    ["head", "AND THROUGH THE AGES"],
    ["boss", "bossAmmonex", "Ammonex", "primeval ocean"], ["boss", "bossOssarius", "Ossarius", "fossil depths"], ["boss", "bossVenom", "Venombloom", "spore jungle"],
    ["boss", "bossOvermind", "The Overmind", "bio core"], ["boss", "bossMammoth", "Mammothrax", "ice age"], ["boss", "bossDrake", "Pyrodrake", "ember age"],
    ["boss", "bossColossus", "The Iron Colossus", "machine age"], ["boss", "bossAstral", "The Astral Seed", "star seed"], ["gap"],
    ["head", "PRIMORDIA 2"], ["line", "An homage to Xenon 2 Megablast (1989)", ""], ["line", "wagiminator.github.io", "CC-BY-SA 3.0"], ["gap"], ["gap"],
    ["big", "THANK YOU FOR PLAYING"], ["gap"], ["gap"], ["end", "THE END"],
  ];
  const ROWH = { logo: 150, sub: 60, gap: 60, head: 70, line: 64, ship: 76, boss: 110, big: 80, end: 0 };
  const creditsLen = CREDITS.reduce((a, c) => a + ROWH[c[0]], 0);
  function pic(ctx, key, x, y, maxW, maxH) {
    const im = Gfx.spr[key];
    if (im) Gfx.draw(ctx, key, x, y, 0, Math.min(maxH / im.h, maxW / im.w, 1.4));
  }
  function drawCredits(ctx, t) {
    const bg = Gfx.bg && Gfx.bg.title;
    if (bg) { ctx.imageSmoothingEnabled = false; ctx.drawImage(bg, 0, 0, W, H); ctx.imageSmoothingEnabled = true; }
    ctx.fillStyle = "rgba(10,4,0,0.8)"; ctx.fillRect(0, 0, W, H);
    const stopAt = creditsLen - H / 2 + 20, scroll = Math.min(t * 62, stopAt);
    let y = H + 40 - scroll;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const c of CREDITS) {
      if (y > -160 && y < H + 160) {
        switch (c[0]) {
          case "logo": if (Gfx.spr.logo) Gfx.draw(ctx, "logo", W / 2, y + 60, 0, Math.min(0.9, 640 / Gfx.spr.logo.w)); break;
          case "sub": ctx.font = `700 20px ${FONT}`; ctx.fillStyle = "rgba(140,230,255,0.95)"; ctx.fillText(c[1], W / 2, y); break;
          case "head": ctx.font = `900 26px ${FONT}`; ctx.fillStyle = "#ffc060"; ctx.fillText(c[1], W / 2, y); break;
          case "line": ctx.font = `700 28px ${BODY}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[1], W / 2, y - 10); ctx.font = `600 19px ${BODY}`; ctx.fillStyle = "rgba(240,220,195,0.85)"; ctx.fillText(c[2], W / 2, y + 16); break;
          case "ship": case "boss": {
            pic(ctx, c[1], W / 2 - 150, y, c[0] === "ship" ? 110 : 160, c[0] === "ship" ? 70 : 96);
            ctx.textAlign = "left"; ctx.font = `700 28px ${BODY}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[2], W / 2 - 50, y - 10);
            ctx.font = `600 19px ${BODY}`; ctx.fillStyle = c[0] === "ship" ? "rgba(240,220,195,0.85)" : "rgba(255,200,160,0.85)"; ctx.fillText(c[3], W / 2 - 50, y + 16); ctx.textAlign = "center"; break;
          }
          case "big": ctx.font = `900 40px ${FONT}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[1], W / 2, y); break;
          case "end": ctx.font = `900 64px ${FONT}`; ctx.fillStyle = "#ffffff"; ctx.shadowColor = "rgba(255,130,30,0.9)"; ctx.shadowBlur = 30; ctx.fillText(c[1], W / 2, y); ctx.shadowBlur = 0; break;
        }
      }
      y += ROWH[c[0]];
    }
    return scroll >= stopAt;
  }

  // the scenes: a picture or a scene drawn in the game, captions, and the voices
  const SCENES = [
    { key: "end1", dur: 10, text: "The Astral Seed bursts in a storm of light. In every age at once, the time rifts begin to close." },
    { flight: true, dur: FLIGHT, text: "The last rift is collapsing behind the ship. Through all the ages at once – home, to the present." },
    {
      key: "end2", dur: 15, pan: -30,
      lines: [[1.0, "e_voss1", "Professor Voss: \"Timeline check complete. Everything is where it belongs... even the dinosaurs.\""], [8.2, "e_voss2", "Professor Voss: \"Welcome home, pilot. You have been gone for four billion years – and twelve minutes.\""]],
    },
    { key: "end3", dur: 12, lines: [[1.0, "e_krix", "Krix: \"Hehehe! The finest pilot of all ages. Krix will remember you... and your credits!\""]] },
    { key: "end4", dur: 12, text: "Life takes its own course again: from the first cells to the giants of the ice, from the first fire to the first machines – and one day, all the way to the stars." },
    { credits: true, dur: 999 },
  ];

  States.ending = {
    t: 0, i: 0,
    enter() {
      this.i = 0; flight.dist = 0; this.done = false;
      A.playSong(A.sampled ? "ending" : "title"); XA.Main.setCursor(false); Fx.clear();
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
        // a dark band behind the captions, so that they stay readable on bright pictures
        if (s.text || s.lines) {
          const gr = ctx.createLinearGradient(0, H - 190, 0, H - 46);
          gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.45, "rgba(0,0,0,0.5)"); gr.addColorStop(1, "rgba(0,0,0,0.7)");
          ctx.fillStyle = gr; ctx.fillRect(0, H - 190, W, 144);
        }
        bars(ctx);
        if (s.text) caption(ctx, s.text, t - 0.6);
        if (s.lines) {
          // the latest line that has been spoken stays as a subtitle
          let cur = null; for (const l of s.lines) if (t >= l[0]) cur = l;
          if (cur) caption(ctx, cur[2], t - cur[0]);
        }
      }
      // fade in and out of every scene
      const a = Math.max(0, 1 - t / 0.8, s.credits ? 0 : (t - (s.dur - 0.8)) / 0.8);
      if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; ctx.fillRect(0, 0, W, H); }
      if (t > 1.5 && Math.floor(t * 2) % 2 && !s.credits) { ctx.font = `600 16px ${BODY}`; ctx.textAlign = "right"; ctx.fillStyle = "rgba(220,230,240,0.5)"; ctx.fillText("Fire to skip", W - 30, H - 22); }
    },
  };
})(window.XA);
