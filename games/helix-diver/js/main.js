/* HELIX DIVER: main loop, scaling, fullscreen, state machine, asset loading */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G, Store, States } = XA;
  const A = XA.Audio, I = XA.Input;
  const W = U.W, H = U.H;

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const view = { scale: 1, ox: 0, oy: 0, dpr: 1 };

  const Main = (XA.Main = { state: "boot", shakeOn: Store.get("shake", true), scanlines: Store.get("scanlines", true) });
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
    // pixel art does not need more than 1920 device pixels across (3 per Amiga pixel); fewer pixels to fill keep the frame rate up
    dpr = Math.min(dpr, 1920 / Math.max(1, cw));
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + "px"; canvas.style.height = ch + "px";
    view.dpr = dpr;
    // one Amiga pixel = 2 logical pixels; snap to whole device pixels per Amiga pixel when that still fills most of the window
    let s = Math.min(canvas.width / W, canvas.height / H);
    const a = 2 * s;
    if (a >= 2 && Math.floor(a) / a > 0.9) s = Math.floor(a) / 2;
    view.scale = s;
    view.ox = Math.round((canvas.width - W * s) / 2);
    view.oy = Math.round((canvas.height - H * s) / 2);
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
  let wakeLock = null, wakeBusy = false, wakeRetry = 0;
  function updateWakeLock(dt) {
    if (wakeRetry > 0) { wakeRetry -= dt; return; }
    if (!navigator.wakeLock || wakeBusy) return;
    // while a game is running (playing, shop, satellite bay) – also between the stages, where only the gamepad may be used
    const want = ((Main.state === "play" && !States.play.paused) || Main.state === "shop" || Main.state === "bay") && !document.hidden;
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
  window.addEventListener("blur", () => { if (Main.state === "play") States.play.pause(); });

  /* ---------- Secret ---------- */
  let typedBuf = "";
  const SECRET = [65, 78, 84, 73, 68, 79, 84, 69].map((c) => String.fromCharCode(c)).join("");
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
  // The simulation runs in fixed steps of one display frame: 1/60 s on 60 Hz screens, 1/120 or 1/144 s on faster ones,
  // so that every frame shows exactly one step and the motion stays even. XA.stepK = step / (1/60).
  const BASE = 1 / 60;
  let STEP = BASE, last = performance.now(), acc = 0;
  XA.stepK = 1;
  const dts = [];
  function measureRate(dt) {
    if (dt <= 0 || dt > 0.1) return;
    dts.push(dt);
    if (dts.length < 120) return;
    const s = dts.slice().sort((a, b) => a - b), med = s[s.length >> 1];
    dts.length = 0;
    const hz = 1 / med;
    const want = hz > 75 ? 1 / Math.min(240, Math.round(hz)) : BASE;
    if (Math.abs(want - STEP) > 1e-5) { STEP = want; XA.stepK = STEP / BASE; }
  }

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
    if (sx || sy) { ctx.beginPath(); ctx.rect(-30, -30, W + 60, H + 60); ctx.clip(); }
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

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    if (dt < 0) dt = 0;
    I.poll(dt);
    updateWakeLock(dt);
    checkSecret();
    globalKeys();
    if (cur.input) cur.input(dt);
    measureRate(dt);
    acc += dt;
    // absorb the jitter of the frame timer: close to a whole number of steps counts as exactly that many
    const k = Math.round(acc / STEP);
    if (k >= 1 && Math.abs(acc - k * STEP) < STEP * 0.3) acc = k * STEP;
    let n = 0;
    const maxN = Math.ceil(0.1 / STEP);
    while (acc >= STEP - 1e-9 && n < maxN) { if (cur.update) cur.update(STEP); acc -= STEP; n++; }
    if (n === maxN) acc = 0;
    render();
    I.endFrame();
  }

  // Test hook: advance the simulation without rendering
  Main.simulate = function (seconds) {
    const n = Math.round(seconds / STEP);
    for (let i = 0; i < n; i++) if (cur.update) cur.update(STEP);
  };

  // Loading screen while the bitmaps are coming in
  let loading = true;
  function drawLoading() {
    if (!loading) return;
    requestAnimationFrame(drawLoading);
    const As = XA.Assets, f = As.total ? As.done / As.total : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    ctx.fillStyle = "#04121e"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(120,220,255,0.25)"; ctx.fillRect(W / 2 - 200, H / 2 + 20, 400, 10);
    ctx.fillStyle = "#7fe6ff"; ctx.fillRect(W / 2 - 200, H / 2 + 20, 400 * f, 10);
    ctx.font = "700 22px Orbitron, Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#cdf6ff";
    ctx.fillText("LOADING", W / 2, H / 2 - 10);
  }
  function start() {
    requestAnimationFrame(drawLoading);
    const go = () => {
      loading = false;
      Gfx.init();
      setState("boot");
      requestAnimationFrame(frame);
    };
    (XA.Assets ? XA.Assets.load() : Promise.resolve()).then(go, go);
  }
  if (document.fonts && document.fonts.load) {
    Promise.race([
      Promise.all([document.fonts.load("900 40px Orbitron"), document.fonts.load("600 20px Rajdhani")]),
      new Promise((r) => setTimeout(r, 1500)),
    ]).then(start, start);
  } else start();
})(window.XA);
