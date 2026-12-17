/* X-Fathom: the ending – the Omega Heart bursts, the ship races up through every stage to the surface,
   Tidewatch welcomes the pilot home, Ozzo counts his crystals, the reef grows over the machines,
   and the credits roll with every hull and every boss. Fire skips to the next scene. */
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
      ctx.fillStyle = "#f2f8ff"; ctx.fillText(part, W / 2, y + i * 34);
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

  // the race to the surface: up through every stage, from the abyss core to the coral shelf, drawn with the game's own layers
  const ROUTE = ["core", "ice", "crystal", "foundry", "hive", "lava", "wreck", "coral"];
  const FLIGHT = 11;
  const flight = { camX: 0, terr: null };
  function drawFlight(ctx, t, dt) {
    if (!flight.terr) flight.terr = G.makeTerrain({ seed: 31, floor: { base: 650, amp: 60, scale: 440 }, ceil: { base: 70, amp: 45, scale: 400 } });
    flight.camX += 1000 * dt;
    const seg = FLIGHT / ROUTE.length, i = Math.min(ROUTE.length - 1, Math.floor(t / seg)), u = (t - i * seg) / seg;
    const th = Gfx.THEMES[ROUTE[i]];
    Gfx.drawBackground(ctx, th, flight.camX, t);
    Gfx.drawTerrain(ctx, th, flight.camX, flight.terr, t);
    // bubbles streaming past, rushing up
    ctx.globalCompositeOperation = "lighter";
    for (let k = 0; k < 28; k++) {
      const y = (k * 97) % (H - 160) + 80, x = W - ((t * 1900 + k * 263) % (W + 300));
      ctx.fillStyle = "rgba(200,240,255,0.13)"; ctx.fillRect(x, y, 170, 2);
    }
    ctx.globalCompositeOperation = "source-over";
    const sx = W * 0.42 + Math.sin(t * 1.3) * 40, sy = H / 2 + Math.sin(t * 2.1) * 70;
    ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "90,200,255", sx - 60, sy, 44, 0.6); ctx.globalCompositeOperation = "source-over";
    Gfx.draw(ctx, "ship", sx, sy, -0.08 + Math.cos(t * 2.1) * 0.1, 1.6);
    Gfx.drawOverlay(ctx, th, flight.camX, t);
    // a flash of light between two stages
    const edge = Math.min(u, 1 - u) * seg;
    if (edge < 0.22 && t > 0.3 && t < FLIGHT - 0.3) { ctx.fillStyle = `rgba(220,245,255,${(0.22 - edge) / 0.22 * 0.55})`; ctx.fillRect(0, 0, W, H); }
    // the depth gauge running down to zero
    const depth = Math.max(0, Math.round(10912 * (1 - Math.min(1, t / (FLIGHT - 0.6))) ** 1.3));
    ctx.font = `900 30px ${FONT}`; ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillStyle = depth > 0 ? "#bfefff" : "#fff7b0";
    ctx.fillText(`DEPTH  ${U.fmt(depth)} m`, W - 40, 60);
  }

  // the credits: the hulls, the people, and every boss
  const CREDITS = [
    ["logo"], ["sub", "B E Y O N D   T H E   A B Y S S"], ["gap"],
    ["head", "STARRING"],
    ["ship", "hull0", "Sprat", "scout"], ["ship", "hull1", "Marlin", "fighter"], ["ship", "hull2", "Manta", "gunship"], ["ship", "hull3", "Orca", "cruiser"],
    ["line", "Ozzo", "trader of the deep"], ["line", "Admiral Vance", "Tidewatch command"], ["gap"],
    ["head", "AND FROM THE DEEP"],
    ["boss", "bossCrab", "Carcinus", "coral shelf"], ["boss", "angler", "The Abyssal Angler", "wreck graveyard"], ["boss", "serpHead", "The Magma Serpent", "magma vents"],
    ["boss", "bossHive", "The Hive Mother", "the hive"], ["boss", "bossLev", "The Iron Leviathan", "trench gate"], ["boss", "bossPrism", "The Prism Colossus", "crystal caverns"],
    ["boss", "bossKraken", "The Cryo Kraken", "frozen rift"], ["boss", "bossOmega", "The Omega Heart", "abyss core"], ["gap"],
    ["head", "X-FATHOM"], ["line", "An homage to X-Out (1990)", ""], ["line", "wagiminator.github.io", "CC-BY-SA 3.0"], ["gap"], ["gap"],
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
    ctx.fillStyle = "rgba(0,6,16,0.8)"; ctx.fillRect(0, 0, W, H);
    const stopAt = creditsLen - H / 2 + 20, scroll = Math.min(t * 62, stopAt);
    let y = H + 40 - scroll;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const c of CREDITS) {
      if (y > -160 && y < H + 160) {
        switch (c[0]) {
          case "logo": if (Gfx.spr.logo) Gfx.draw(ctx, "logo", W / 2, y + 60, 0, Math.min(0.9, 640 / Gfx.spr.logo.w)); break;
          case "sub": ctx.font = `700 20px ${FONT}`; ctx.fillStyle = "rgba(255,200,120,0.95)"; ctx.fillText(c[1], W / 2, y); break;
          case "head": ctx.font = `900 26px ${FONT}`; ctx.fillStyle = "#7fe6ff"; ctx.fillText(c[1], W / 2, y); break;
          case "line": ctx.font = `700 28px ${BODY}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[1], W / 2, y - 10); ctx.font = `600 19px ${BODY}`; ctx.fillStyle = "rgba(190,225,240,0.85)"; ctx.fillText(c[2], W / 2, y + 16); break;
          case "ship": case "boss": {
            pic(ctx, c[1], W / 2 - 150, y, c[0] === "ship" ? 130 : 160, c[0] === "ship" ? 56 : 96);
            ctx.textAlign = "left"; ctx.font = `700 28px ${BODY}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[2], W / 2 - 50, y - 10);
            ctx.font = `600 19px ${BODY}`; ctx.fillStyle = c[0] === "ship" ? "rgba(190,225,240,0.85)" : "rgba(255,200,160,0.85)"; ctx.fillText(c[3], W / 2 - 50, y + 16); ctx.textAlign = "center"; break;
          }
          case "big": ctx.font = `900 40px ${FONT}`; ctx.fillStyle = "#ffffff"; ctx.fillText(c[1], W / 2, y); break;
          case "end": ctx.font = `900 64px ${FONT}`; ctx.fillStyle = "#ffffff"; ctx.shadowColor = "rgba(40,200,255,0.9)"; ctx.shadowBlur = 30; ctx.fillText(c[1], W / 2, y); ctx.shadowBlur = 0; break;
        }
      }
      y += ROWH[c[0]];
    }
    return scroll >= stopAt;
  }

  // the scenes: a picture or a scene drawn in the game, captions, and the voices
  const SCENES = [
    { key: "end1", dur: 10, text: "The Omega Heart bursts. A shock wave rolls through the abyss – and one by one, the lights of its machines go out." },
    { flight: true, dur: FLIGHT, text: "The trench is caving in. Full throttle – straight up, towards the light." },
    {
      key: "end2", dur: 16.5, pan: -30,
      lines: [[1.0, "e_adm1", "Admiral Vance: \"Tidewatch to pilot – we have you on sonar. The deep has gone quiet. All the way down.\""], [8.6, "e_adm2", "Admiral Vance: \"Welcome back to the surface, pilot. Take a breath of real air – you've earned it.\""]],
    },
    { key: "end3", dur: 13.5, lines: [[1.0, "e_ozzo", "Ozzo: \"Hehehe... best customer I ever had! Come back soon, pilot – the ocean is big, and Ozzo always has new stock.\""]] },
    { key: "end4", dur: 12, text: "On the coral shelf, the reef grows over the silent machines and the fish come back. The deep is quiet again – but it is old, and it remembers." },
    { credits: true, dur: 999 },
  ];

  States.ending = {
    t: 0, i: 0,
    enter() {
      this.i = 0; flight.camX = 0; this.done = false;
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
