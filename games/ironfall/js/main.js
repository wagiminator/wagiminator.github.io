/* Ironfall: main loop, scaling, fullscreen, state machine */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G, Store, States } = XA;
  const A = XA.Audio, I = XA.Input;
  const W = U.W, H = U.H;

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const view = { scale: 1, ox: 0, oy: 0, dpr: 1 };

  const Main = (XA.Main = { state: "boot", shakeOn: Store.get("shake", true), scanlines: Store.get("scanlines", true), deviceScale: 1 });
  let cur = States.boot;

  function setState(name, arg) {
    Main.state = name;
    cur = States[name];
    if (cur.enter) cur.enter(arg);
  }
  Main.setState = setState;
  XA.UI.bind(setState);

  function resize() {
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = window.innerWidth, ch = window.innerHeight;
    dpr = Math.min(dpr, 2560 / Math.max(1, cw));
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + "px"; canvas.style.height = ch + "px";
    view.dpr = dpr;
    view.scale = Math.min(canvas.width / W, canvas.height / H);
    view.ox = (canvas.width - W * view.scale) / 2;
    view.ox = Math.round(view.ox); view.oy = Math.round((canvas.height - H * view.scale) / 2);
    Main.deviceScale = view.scale;
  }
  window.addEventListener("resize", resize);
  resize();
  I.attachMouse(canvas, (cx, cy) => ({ x: (cx * view.dpr - view.ox) / view.scale, y: (cy * view.dpr - view.oy) / view.scale }));
  I.onGesture = () => A.init();

  Main.toggleFullscreen = function () {
    if (document.fullscreenElement) { if (document.exitFullscreen) document.exitFullscreen(); }
    else {
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) { const p = req.call(el, { navigationUI: "hide" }); if (p && p.catch) p.catch(() => {}); }
    }
  };
  Main.setCursor = function (visible) { canvas.style.cursor = visible ? "default" : "none"; };

  // Pause when the page is hidden or loses focus
  document.addEventListener("visibilitychange", () => { if (document.hidden && Main.state === "play") States.play.pause(); });

  /* ---------- Keep the screen awake while playing (gamepad input does not reset the screen saver) ---------- */
  let wakeLock = null, wakeBusy = false;
  function updateWakeLock() {
    if (!navigator.wakeLock || wakeBusy) return;
    const want = Main.state === "play" && !States.play.paused && !document.hidden;
    if (want && !wakeLock) {
      wakeBusy = true;
      navigator.wakeLock.request("screen").then((l) => {
        wakeLock = l; wakeBusy = false;
        l.addEventListener("release", () => { if (wakeLock === l) wakeLock = null; });
      }).catch(() => { wakeBusy = false; wakeRetry = 5; });
    } else if (!want && wakeLock) {
      const l = wakeLock; wakeLock = null;
      l.release().catch(() => {});
    }
  }
  let wakeRetry = 0;
  window.addEventListener("blur", () => { if (Main.state === "play") States.play.pause(); });

  /* ---------- Secret ---------- */
  let typedBuf = "";
  const SECRET = [83, 84, 69, 69, 76, 83, 75, 73, 78].map((c) => String.fromCharCode(c)).join("");
  const PADSEQ = ["p12", "p12", "p13", "p13", "p14", "p15", "p14", "p15", "p1", "p0"].join(",");
  function toggleSecret() {
    G.cheat = !G.cheat;
    if (G.cheat && G.run) G.run.cheated = true;
    A.sfx(G.cheat ? "secret" : "secretOff");
  }
  function checkSecret() {
    if (Main.state === "nameentry") { typedBuf = ""; return; }
    for (const ch of I.typed) typedBuf = (typedBuf + ch.toUpperCase()).slice(-12);
    if (typedBuf.endsWith(SECRET)) { typedBuf = ""; toggleSecret(); }
    if (I.seq.length >= 10 && I.seq.slice(-10).join(",") === PADSEQ) { I.seq.length = 0; toggleSecret(); }
  }

  function globalKeys() {
    if (Main.state === "nameentry") return;
    if (I.pressed.has("KeyF")) Main.toggleFullscreen();
    if (I.pressed.has("KeyM")) A.toggleMute();
  }

  /* ---------- Loop ---------- */
  const STEP = 1 / 60;
  let last = performance.now(), acc = 0;

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    let sx = 0, sy = 0;
    if (Main.shakeOn && Fx.shake > 0.3 && Main.state === "play") { sx = U.rand(-Fx.shake, Fx.shake); sy = U.rand(-Fx.shake, Fx.shake); }
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox + sx * view.scale, view.oy + sy * view.scale);
    if (sx || sy) {
      // zoom in a little while shaking so that no empty edge becomes visible
      const z = 1 + (2 * Fx.shake + 2) / H;
      ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(-30, -30, W + 60, H + 60); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    cur.draw(ctx);
    if (Fx.flash > 0.01) { ctx.fillStyle = `rgba(${Fx.flashRGB},${Math.min(1, Fx.flash)})`; ctx.fillRect(-30, -30, W + 60, H + 60); }
    ctx.restore();
    // hide what the shake moved into the letterbox
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000";
    if (view.ox > 0) { ctx.fillRect(0, 0, view.ox, canvas.height); ctx.fillRect(canvas.width - view.ox, 0, view.ox, canvas.height); }
    if (view.oy > 0) { ctx.fillRect(0, 0, canvas.width, view.oy); ctx.fillRect(0, canvas.height - view.oy, canvas.width, view.oy); }
    if (Main.scanlines) drawScanlines();
  }

  /* ---------- Scanlines like on a CRT: a thin dark line at the bottom of every Amiga pixel row (2 logical pixels) ---------- */
  let scanPat = null, scanP = 0;
  function drawScanlines() {
    const p = Math.max(2, Math.round(2 * view.scale));
    if (p !== scanP) {
      scanP = p;
      const c = document.createElement("canvas"); c.width = 4; c.height = p;
      const g = c.getContext("2d"), d = Math.max(1, Math.floor(p / 3));
      g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, p - d, 4, d);
      scanPat = ctx.createPattern(c, "repeat");
    }
    ctx.save();
    ctx.translate(Math.round(view.ox), Math.round(view.oy));
    ctx.fillStyle = scanPat;
    ctx.fillRect(0, 0, Math.round(W * view.scale), Math.round(H * view.scale));
    ctx.restore();
  }

  // adaptive effect quality: fewer particles if the machine cannot keep up
  let slowT = 0, fastT = 0;
  function adapt(dt) {
    if (Main.state !== "play" || document.hidden) return;
    if (dt > 1 / 42) { slowT += dt; fastT = 0; } else { fastT += dt; slowT = Math.max(0, slowT - dt * 0.5); }
    if (slowT > 2) { slowT = 0; Fx.q = Math.max(0.35, Fx.q - 0.2); Fx.max = Math.round(2200 * Fx.q); }
    if (fastT > 12 && Fx.q < 1) { fastT = 0; Fx.q = Math.min(1, Fx.q + 0.1); Fx.max = Math.round(2200 * Fx.q); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0 && dt < 0.25) adapt(dt);
    if (dt > 0.25) dt = 0.25;
    if (dt < 0) dt = 0;
    if (Math.abs(dt - STEP) < STEP * 0.2) dt = STEP; // 60 Hz screens: exactly one step per picture
    I.poll(dt);
    I.latch();
    if (wakeRetry > 0) wakeRetry -= dt; else updateWakeLock();
    checkSecret();
    globalKeys();
    if (cur.input) cur.input(dt);
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 6) { if (cur.update) cur.update(STEP); I.stepDone(); acc -= STEP; n++; }
    if (n === 6) acc = 0;
    render();
    I.endFrame();
  }

  // Test hook: advance the simulation without rendering
  Main.simulate = function (seconds) {
    const n = Math.round(seconds / STEP);
    for (let i = 0; i < n; i++) if (cur.update) cur.update(STEP);
  };

  function start() { requestAnimationFrame(frame); }
  setState("boot");
  XA.Assets.load();
  if (document.fonts && document.fonts.load) Promise.race([document.fonts.load("16px 'Press Start 2P'"), new Promise((r) => setTimeout(r, 1500))]).then(start, start);
  else start();
})(window.XA);
