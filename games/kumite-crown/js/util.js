/* Kumite Crown: helpers, storage and input (keyboard for two players, gamepads, touch) */
"use strict";
window.KC = window.KC || {};

(function (KC) {
  const U = (KC.U = {});
  U.W = 640;            // the game draws into a 640 x 360 pixel screen (16:9) that is scaled up without smoothing
  U.H = 360;
  U.GROUND = 334;       // feet line on screen
  U.WORLD = 1000;       // width of a stage
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  U.randi = (a, b) => Math.floor(U.rand(a, b + 1));
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.chance = (p) => Math.random() < p;
  U.shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  U.fmt = (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  U.overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  KC.Store = {
    get(k, d) { try { const v = localStorage.getItem("kumitecrown." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("kumitecrown." + k, JSON.stringify(v)); } catch (e) { /* storage not available */ } },
  };

  /* ---------- Input ----------
     Every player has a "pad" with directions and six buttons:
     lp hp lk hk (punches and kicks), s1 s2 (special buttons), start.
     Player 1: WASD + U I J K O L, or the arrow keys when no second keyboard player is set.
     Player 2: arrow keys + Numpad 4 5 1 2 6 3 (or the second gamepad).                       */
  const BTN = ["lp", "hp", "lk", "hk", "s1", "s2", "start"];
  const KEYMAP = [
    { up: ["KeyW"], down: ["KeyS"], left: ["KeyA"], right: ["KeyD"],
      lp: ["KeyU"], hp: ["KeyI"], lk: ["KeyJ"], hk: ["KeyK"], s1: ["KeyO"], s2: ["KeyL"], start: ["Enter", "Space"] },
    { up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowLeft"], right: ["ArrowRight"],
      lp: ["Numpad4", "Comma"], hp: ["Numpad5", "Period"], lk: ["Numpad1", "KeyM"], hk: ["Numpad2", "KeyN"],
      s1: ["Numpad6", "Slash"], s2: ["Numpad3", "KeyB"], start: ["NumpadEnter", "Backspace"] },
  ];
  // standard gamepad: 0 A 1 B 2 X 3 Y 4 LB 5 RB 6 LT 7 RT 9 start 12-15 d-pad
  const PADMAP = { lp: [2], hp: [3], lk: [0], hk: [1], s1: [4, 6], s2: [5, 7], start: [9] };

  const keys = new Set(), pressedKeys = new Set();
  const I = (KC.Input = {
    keys, pressedKeys, lastDevice: "keyboard", touchActive: false, onGesture: null,
    players: [mkPlayer(), mkPlayer()],
    padIndex: [null, null],      // which gamepad drives which player
    arrowsForP1: true,           // in one-player modes the arrow keys also move player 1
  });
  function mkPlayer() {
    return { h: { up: 0, down: 0, left: 0, right: 0 }, held: {}, pressed: {}, prevHeld: {}, any: false };
  }

  const PREVENT = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Backspace", "Tab", "Enter", "Slash"]);
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey && !/^Control/.test(e.code)) || e.metaKey || e.altKey) return;
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) { keys.add(e.code); pressedKeys.add(e.code); }
    I.lastDevice = "keyboard";
    if (I.onGesture) I.onGesture();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => { keys.clear(); touch.clear(); });

  /* ---------- touch controls: a stick on the left, six buttons on the right ---------- */
  const touch = new Map();  // pointerId -> {x, y, role}
  I.touchState = { stick: null, dir: { x: 0, y: 0 }, btn: {} };
  I.touchLayout = function () {
    const W = U.W, H = U.H;
    return {
      stick: { x: 74, y: H - 78, r: 46 },
      buttons: [
        { id: "lp", x: W - 152, y: H - 104, r: 22, label: "LP" },
        { id: "hp", x: W - 104, y: H - 118, r: 22, label: "HP" },
        { id: "s1", x: W - 56, y: H - 132, r: 20, label: "S1" },
        { id: "lk", x: W - 140, y: H - 54, r: 22, label: "LK" },
        { id: "hk", x: W - 92, y: H - 66, r: 22, label: "HK" },
        { id: "s2", x: W - 44, y: H - 80, r: 20, label: "S2" },
      ],
      pause: { x: W / 2, y: 46, r: 13 },
    };
  };
  I.attachPointer = function (canvas, toLogical) {
    const down = (e) => {
      const p = toLogical(e.clientX, e.clientY);
      I.pointer = { x: p.x, y: p.y, clicked: true, type: e.pointerType };
      if (e.pointerType === "touch") {
        I.touchActive = true; I.lastDevice = "touch";
        const L = I.touchLayout();
        let role = null;
        if (Math.hypot(p.x - L.stick.x, p.y - L.stick.y) < L.stick.r * 1.9 || p.x < U.W * 0.35) role = "stick";
        else for (const b of L.buttons) if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 8) role = b.id;
        if (Math.hypot(p.x - L.pause.x, p.y - L.pause.y) < L.pause.r + 8) role = "pause";
        touch.set(e.pointerId, { x: p.x, y: p.y, ox: p.x, oy: p.y, role });
        if (role && role !== "stick") I.touchState.btn[role] = 2;
        if (role === "pause") I.touchPause = true;
      } else I.lastDevice = "mouse";
      if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (I.onGesture) I.onGesture();
      e.preventDefault();
    };
    const move = (e) => {
      const p = toLogical(e.clientX, e.clientY);
      const t = touch.get(e.pointerId);
      if (t) { t.x = p.x; t.y = p.y; }
      if (!I.pointer) I.pointer = { x: p.x, y: p.y };
      I.pointer.x = p.x; I.pointer.y = p.y; I.pointer.moved = true;
    };
    const up = (e) => {
      const t = touch.get(e.pointerId);
      if (t && t.role && t.role !== "stick") I.touchState.btn[t.role] = 0;
      touch.delete(e.pointerId);
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  };
  function touchDir() {
    const L = I.touchLayout();
    let dir = { x: 0, y: 0 }, stick = null;
    for (const t of touch.values()) {
      if (t.role !== "stick") continue;
      const cx = L.stick.x, cy = L.stick.y;
      const dx = t.x - cx, dy = t.y - cy;
      stick = { x: t.x, y: t.y };
      const l = Math.hypot(dx, dy);
      if (l > 12) {
        const a = Math.atan2(dy, dx);
        dir.x = Math.abs(Math.cos(a)) > 0.38 ? Math.sign(dx) : 0;
        dir.y = Math.abs(Math.sin(a)) > 0.38 ? Math.sign(dy) : 0;
      }
    }
    I.touchState.stick = stick;
    I.touchState.dir = dir;
    return dir;
  }

  I.anyGamepad = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected) return true;
    return false;
  };

  I.poll = function () {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter((p) => p && p.connected) : [];
    const tdir = touchDir();
    for (let n = 0; n < 2; n++) {
      const P = I.players[n];
      P.prevHeld = P.held;
      const held = {};
      const h = { up: 0, down: 0, left: 0, right: 0 };
      const km = KEYMAP[n];
      const has = (list) => list.some((k) => keys.has(k));
      for (const d of ["up", "down", "left", "right"]) if (has(km[d])) h[d] = 1;
      if (n === 0 && I.arrowsForP1) for (const d of ["up", "down", "left", "right"]) if (has(KEYMAP[1][d])) h[d] = 1;
      for (const b of BTN) if (has(km[b])) held[b] = true;
      if (n === 0 && I.arrowsForP1) {
        if (keys.has("Enter") || keys.has("Space")) held.start = true;
        // Z X C V on the arrow-key side as an alternative layout
        if (keys.has("KeyZ")) held.lp = true; if (keys.has("KeyX")) held.hp = true;
        if (keys.has("KeyC")) held.lk = true; if (keys.has("KeyV")) held.hk = true;
      }
      // gamepad: player 1 takes the first pad; player 2 the second (or the first if P1 uses the keyboard in versus)
      const gp = pads[I.padIndex[n] != null ? I.padIndex[n] : n];
      if (gp) {
        const b = gp.buttons.map((x) => x.pressed || x.value > 0.5);
        for (const k in PADMAP) if (PADMAP[k].some((i) => b[i])) held[k] = true;
        if (b[8]) held.back = true;
        const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
        if (b[14] || ax < -0.45) h.left = 1;
        if (b[15] || ax > 0.45) h.right = 1;
        if (b[12] || ay < -0.5) h.up = 1;
        if (b[13] || ay > 0.5) h.down = 1;
        if (b.some((x) => x) || Math.abs(ax) > 0.5 || Math.abs(ay) > 0.5) I.lastDevice = "pad";
      }
      if (n === 0 && I.touchActive) {
        if (tdir.x < 0) h.left = 1; if (tdir.x > 0) h.right = 1;
        if (tdir.y < 0) h.up = 1; if (tdir.y > 0) h.down = 1;
        for (const b of ["lp", "hp", "lk", "hk", "s1", "s2"]) if (I.touchState.btn[b]) held[b] = true;
      }
      P.h = h; P.held = held;
      P.pressed = {};
      for (const k in held) if (held[k] && !P.prevHeld[k]) P.pressed[k] = true;
      P.any = Object.keys(P.pressed).length > 0;
      if (P.any && I.onGesture) I.onGesture();
    }
  };

  // menu helpers: either player (and the mouse) can drive menus
  const rep = { t: 0, dir: null };
  I.menuDir = function (dt) {
    let d = null;
    for (const P of I.players) {
      if (P.h.up) d = "up"; else if (P.h.down) d = "down"; else if (P.h.left) d = "left"; else if (P.h.right) d = "right";
      if (d) break;
    }
    if (!d) { rep.dir = null; return null; }
    if (d !== rep.dir) { rep.dir = d; rep.t = 0.32; return d; }
    rep.t -= dt;
    if (rep.t <= 0) { rep.t = 0.1; return d; }
    return null;
  };
  I.menuDirFor = function (n, dt) {
    const P = I.players[n];
    const st = (P._rep = P._rep || { t: 0, dir: null });
    let d = P.h.up ? "up" : P.h.down ? "down" : P.h.left ? "left" : P.h.right ? "right" : null;
    if (!d) { st.dir = null; return null; }
    if (d !== st.dir) { st.dir = d; st.t = 0.32; return d; }
    st.t -= dt;
    if (st.t <= 0) { st.t = 0.12; return d; }
    return null;
  };
  I.confirm = (n) => {
    const list = n == null ? I.players : [I.players[n]];
    return list.some((P) => P.pressed.lp || P.pressed.lk || P.pressed.start) || (n == null && (pressedKeys.has("Enter") || pressedKeys.has("Space")));
  };
  I.cancel = (n) => {
    const list = n == null ? I.players : [I.players[n]];
    return list.some((P) => P.pressed.hp || P.pressed.hk || P.held.back && !P.prevHeld.back) || pressedKeys.has("Escape") || (n == null && pressedKeys.has("Backspace"));
  };
  I.key = (code) => pressedKeys.has(code);
  I.endFrame = function () {
    pressedKeys.clear();
    if (I.pointer) { I.pointer.clicked = false; I.pointer.moved = false; }
    I.touchPause = false;
  };
})(window.KC);
