/* Kumite Crown: main loop, 16:9 pixel scaling, fullscreen, screen wake lock, state machine */
"use strict";

(function (KC) {
  const U = KC.U, I = KC.Input, S = KC.Settings;
  const canvas = document.getElementById("game");
  const out = canvas.getContext("2d");
  // the game itself is drawn into a small 640 x 360 canvas, which is then scaled up with hard pixels
  const low = document.createElement("canvas");
  low.width = U.W; low.height = U.H;
  const ctx = low.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const view = { scale: 1, ox: 0, oy: 0, dpr: 1, w: U.W, h: U.H };

  const Main = (KC.Main = { state: "boot" });
  let cur = KC.States.boot;
  function setState(name, arg) {
    Main.state = name;
    cur = KC.States[name];
    if (cur.enter) cur.enter(arg);
  }
  KC.bindStates(setState);
  Main.setState = setState;

  let scan = null;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = window.innerWidth, ch = window.innerHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + "px"; canvas.style.height = ch + "px";
    view.dpr = dpr;
    // keep 16:9; use whole-number scales when that still fills most of the window
    let s = Math.min(canvas.width / U.W, canvas.height / U.H);
    if (s >= 2 && Math.floor(s) / s > 0.9) s = Math.floor(s);
    view.scale = s;
    view.w = Math.round(U.W * s); view.h = Math.round(U.H * s);
    view.ox = Math.round((canvas.width - view.w) / 2);
    view.oy = Math.round((canvas.height - view.h) / 2);
    // scanline pattern, one dark line every game pixel
    scan = document.createElement("canvas");
    const ps = Math.max(2, Math.round(s));
    scan.width = 4; scan.height = ps;
    const c = scan.getContext("2d");
    c.fillStyle = "rgba(0,0,0,0.22)"; c.fillRect(0, ps - Math.max(1, Math.floor(ps / 3)), 4, Math.max(1, Math.floor(ps / 3)));
    scan.pattern = out.createPattern(scan, "repeat");
  }
  window.addEventListener("resize", resize);
  resize();
  I.attachPointer(canvas, (cx, cy) => ({ x: (cx * view.dpr - view.ox) / view.scale, y: (cy * view.dpr - view.oy) / view.scale }));
  I.onGesture = () => { KC.Audio.init(); updateWakeLock(true); };

  Main.toggleFullscreen = function () {
    if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
    else {
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) { const p = req.call(el, { navigationUI: "hide" }); if (p && p.catch) p.catch(() => {}); }
    }
  };
  canvas.addEventListener("dblclick", () => Main.toggleFullscreen());

  function pauseIfFighting() { if (Main.state === "fight" && KC.States.fight.fight && !KC.States.fight.endT && !KC.States.fight.menu) KC.States.fight.pause(true); }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { pauseIfFighting(); KC.Audio.musicStop && document.hidden && null; } });
  window.addEventListener("blur", pauseIfFighting);

  /* keep the screen awake during a fight (gamepads do not reset the screen saver) */
  let wakeLock = null, wakeBusy = false;
  function updateWakeLock() {
    if (!navigator.wakeLock || wakeBusy) return;
    if (wakeLock && wakeLock.released) wakeLock = null;
    const want = Main.state !== "title" && !document.hidden;
    if (want && !wakeLock) {
      wakeBusy = true;
      navigator.wakeLock.request("screen").then((l) => { wakeLock = l; wakeBusy = false; }).catch(() => { wakeBusy = false; });
    } else if (!want && wakeLock) { const l = wakeLock; wakeLock = null; l.release().catch(() => {}); }
  }

  const STEP = 1 / 60;
  let last = performance.now(), acc = 0, frames = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.25) dt = 0.25; if (dt < 0) dt = 0;
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) {
      I.poll();
      if (I.key("KeyF")) Main.toggleFullscreen();
      if (I.key("KeyM")) KC.Audio.toggleMute();
      if (I.key("F2")) KC.debugBoxes = !KC.debugBoxes;
      if (cur.update) cur.update(STEP);
      I.endFrame();
      acc -= STEP; n++;
    }
    if (n === 5) acc = 0;
    if (++frames % 30 === 0) updateWakeLock();
    render();
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    cur.draw(ctx);
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.fillStyle = "#000"; out.fillRect(0, 0, canvas.width, canvas.height);
    out.imageSmoothingEnabled = false;
    out.drawImage(low, 0, 0, U.W, U.H, view.ox, view.oy, view.w, view.h);
    if (S.scanlines && view.scale >= 2 && scan.pattern) {
      out.save(); out.translate(view.ox, view.oy); out.fillStyle = scan.pattern; out.fillRect(0, 0, view.w, view.h); out.restore();
    }
  }
  // test hook: run the simulation without drawing
  Main.simulate = function (seconds) { for (let i = 0; i < seconds * 60; i++) { I.poll(); if (cur.update) cur.update(STEP); I.endFrame(); } };
  Main.render = render;
  Main.low = low;

  function start() { setState("boot"); requestAnimationFrame(frame); }
  if (document.fonts && document.fonts.load) {
    Promise.race([document.fonts.load("12px 'Press Start 2P'"), new Promise((r) => setTimeout(r, 1500))]).then(start, start);
  } else start();
})(window.KC);
