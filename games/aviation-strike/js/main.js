/* Aviation Strike: main loop, scaling, fullscreen, screen wake lock, state machine (as in Aviation General) */
"use strict";

(function (AS) {
  const { U, States } = AS;
  const A = AS.Audio, I = AS.Input;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const view = { scale: 1, dpr: 1 };

  const Main = (AS.Main = { state: "boot", view });
  let cur = States.boot;
  Main.setState = function (name, arg) {
    Main.state = name;
    cur = States[name];
    I.m.lrelease = I.m.rrelease = I.m.lpress = false;
    if (name === "title" || name === "campaign" || name === "armies") A.scene("title");
    if (cur.enter) cur.enter(arg);
  };

  // the logical screen is 720 high and as wide as the window (960…1920)
  function resize() {
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = window.innerWidth, ch = window.innerHeight;
    dpr = Math.min(dpr, 2560 / Math.max(1, cw));
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + "px"; canvas.style.height = ch + "px";
    view.dpr = dpr;
    view.scale = canvas.height / U.H;
    U.W = Math.round(U.clamp(canvas.width / view.scale, 960, 2200));
    view.scale = Math.min(canvas.height / U.H, canvas.width / U.W);
    U.pxScale = view.scale; // device pixels per logical pixel
    view.ox = (canvas.width - U.W * view.scale) / 2; view.oy = (canvas.height - U.H * view.scale) / 2;
  }
  window.addEventListener("resize", resize);
  resize();
  I.attach(canvas, (cx, cy) => ({ x: (cx * view.dpr - view.ox) / view.scale, y: (cy * view.dpr - view.oy) / view.scale }));
  I.onGesture = () => { A.init(); updateWakeLock(); };

  Main.toggleFullscreen = function () {
    if (document.fullscreenElement) { if (document.exitFullscreen) document.exitFullscreen(); }
    else {
      const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) { const p = req.call(el, { navigationUI: "hide" }); if (p && p.catch) p.catch(() => {}); }
    }
  };

  /* keep the screen awake during a battle */
  let wakeLock = null, wakeBusy = false;
  function updateWakeLock() {
    if (!navigator.wakeLock || wakeBusy) return;
    if (wakeLock && wakeLock.released) wakeLock = null;
    const want = Main.state === "play" && !document.hidden;
    if (want && !wakeLock) {
      wakeBusy = true;
      navigator.wakeLock.request("screen").then((l) => { wakeLock = l; wakeBusy = false; }).catch(() => { wakeBusy = false; });
    } else if (!want && wakeLock) { const l = wakeLock; wakeLock = null; l.release().catch(() => {}); }
  }
  document.addEventListener("visibilitychange", () => { updateWakeLock(); if (document.hidden && Main.state === "play" && AS.P && AS.P.speed) { AS.P.speed = 0; } });

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    I.poll(dt);
    if (I.key("KeyF")) Main.toggleFullscreen();
    if (I.key("KeyM")) A.toggleMute();
    if (cur.input) cur.input(dt);
    if (cur.update) cur.update(dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // in the 3D view the 2D canvas only carries the HUD: it is cleared, the 3D canvas shows through
    const r3 = AS.R3 && AS.R3.on && Main.state === "play" && AS.P && AS.P.is3d;
    if (AS.R3) AS.R3.show(!!r3);
    if (r3) ctx.clearRect(0, 0, canvas.width, canvas.height);
    else { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, U.W, U.H); ctx.clip();
    cur.draw(ctx);
    ctx.restore();
    // the gamepad cursor
    if (I.lastDevice === "pad") { ctx.strokeStyle = "#ffd36a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(I.m.x, I.m.y, 9, 0, U.TAU); ctx.moveTo(I.m.x - 14, I.m.y); ctx.lineTo(I.m.x + 14, I.m.y); ctx.moveTo(I.m.x, I.m.y - 14); ctx.lineTo(I.m.x, I.m.y + 14); ctx.stroke(); }
    I.endFrame();
    updateWakeLock();
  }
  Main.setState("boot");
  requestAnimationFrame(frame);
})(window.AS);
