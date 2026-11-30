/* Aviation Strike: helpers, input (mouse, touch, keyboard, gamepad) and storage.
   Taken over from Aviation General; the logical screen is 720 units high and as wide as the window. */
"use strict";
window.AS = window.AS || {};

(function (AS) {
  const U = (AS.U = {});
  U.H = 720;
  U.W = 1280; // set by main.js from the window's aspect ratio
  U.TAU = Math.PI * 2;
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.random = Math.random;
  U.rand = (a = 1, b) => (b === undefined ? U.random() * a : a + U.random() * (b - a));
  U.randi = (a, b) => Math.floor(U.rand(a, b + 1));
  U.pick = (arr) => arr[Math.floor(U.random() * arr.length)];
  U.chance = (p) => U.random() < p;
  U.ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  U.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  U.angTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
  U.angDiff = (a, b) => { let d = (b - a) % U.TAU; if (d > Math.PI) d -= U.TAU; if (d < -Math.PI) d += U.TAU; return d; };
  U.turn = (a, b, max) => { const d = U.angDiff(a, b); return Math.abs(d) <= max ? b : a + Math.sign(d) * max; };
  U.rng = (seed) => {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  };
  U.seed = (n) => { U.random = n == null ? Math.random : U.rng(n); };
  // smooth value noise for terrain
  U.noise2 = (seed) => {
    const hash = (x, y) => { let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  };
  // a binary min-heap of [key, value]
  U.heap = function () {
    const k = [], v = [];
    return {
      push(key, val) { k.push(key); v.push(val); let i = k.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= k[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; } },
      pop() { const r = v[0], lk = k.pop(), lv = v.pop(); if (k.length) { k[0] = lk; v[0] = lv; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < k.length && k[a] < k[m]) m = a; if (b < k.length && k[b] < k[m]) m = b; if (m === i) break; [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]]; i = m; } } return r; },
      get size() { return k.length; },
      clear() { k.length = 0; v.length = 0; },
    };
  };
  U.fmtTime = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

  /* ---------- Storage ---------- */
  AS.Store = {
    get(k, d) { try { const v = localStorage.getItem("aviationstrike." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("aviationstrike." + k, JSON.stringify(v)); } catch (e) { /* storage not available */ } },
  };

  /* ---------- Input ----------
     Mouse: left = select (click or box), right = order, right/middle drag or the screen edge = scroll, wheel = zoom.
     Touch: tap = select or order (see play.js), one finger drag = scroll, two fingers = zoom.
     Keyboard and gamepad as listed in the help screen.                                                     */
  const GAME_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Backspace", "Tab", "F1"]);
  const I = (AS.Input = {
    keys: new Set(), pressed: new Set(),
    shift: false, ctrl: false,
    m: { x: 640, y: 360, inside: true, moved: false, wheel: 0, pinch: 1,
      ldown: false, lpress: false, lrelease: false, lx: 0, ly: 0, ldist: 0, dbl: false,
      rdown: false, rpress: false, rrelease: false, rx: 0, ry: 0, rdist: 0,
      mdown: false, panX: 0, panY: 0, midX: 0, midY: 0 },
    pad: { connected: false, buttons: [], prev: [], pressed: new Set(), lx: 0, ly: 0, rx: 0, ry: 0 },
    touch: false, lastDevice: "mouse", onGesture: null,
  });

  if (typeof window.addEventListener === "function") {
    window.addEventListener("keydown", (e) => {
      I.shift = e.shiftKey; I.ctrl = e.ctrlKey || e.metaKey;
      if (e.altKey) return;
      if (GAME_KEYS.has(e.code) || (I.ctrl && /^Digit/.test(e.code))) e.preventDefault();
      if (!e.repeat) { I.keys.add(e.code); I.pressed.add(e.code); }
      I.lastDevice = "keyboard";
      if (I.onGesture) I.onGesture();
    });
    window.addEventListener("keyup", (e) => { I.keys.delete(e.code); I.shift = e.shiftKey; I.ctrl = e.ctrlKey || e.metaKey; });
    window.addEventListener("blur", () => { I.keys.clear(); I.m.ldown = I.m.rdown = I.m.mdown = false; I.shift = I.ctrl = false; });
  }

  I.attach = function (canvas, toLogical) {
    const m = I.m, pts = new Map();
    let pinch0 = 0, lastTap = 0;
    const pos = (e) => { const p = toLogical(e.clientX, e.clientY); m.x = p.x; m.y = p.y; };
    canvas.addEventListener("pointermove", (e) => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, toLogical(e.clientX, e.clientY));
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch0) m.pinch *= d / pinch0;
        pinch0 = d;
        return;
      }
      const ox = m.x, oy = m.y;
      pos(e); m.moved = true; m.inside = true;
      I.shift = e.shiftKey; I.ctrl = e.ctrlKey || e.metaKey;
      const dx = m.x - ox, dy = m.y - oy;
      if (m.ldown) m.ldist += Math.abs(dx) + Math.abs(dy);
      if (m.rdown) { m.rdist += Math.abs(dx) + Math.abs(dy); if (m.rdist > 8) { m.panX += dx; m.panY += dy; } }
      if (m.mdown) { m.panX += dx; m.panY += dy; m.midX += dx; m.midY += dy; }
      if (I.touch && m.ldown && !I.boxMode) { m.panX += dx; m.panY += dy; }
      I.lastDevice = "mouse";
    });
    canvas.addEventListener("pointerdown", (e) => {
      pts.set(e.pointerId, toLogical(e.clientX, e.clientY));
      I.touch = e.pointerType === "touch";
      if (pts.size === 2) { pinch0 = 0; m.ldown = false; m.cancel = true; return; }
      pos(e);
      I.shift = e.shiftKey; I.ctrl = e.ctrlKey || e.metaKey;
      I.lastDevice = "mouse";
      if (e.button === 2) { m.rdown = true; m.rpress = true; m.rx = m.x; m.ry = m.y; m.rdist = 0; }
      else if (e.button === 1) m.mdown = true;
      else {
        const now = performance.now();
        m.dbl = now - lastTap < 320; lastTap = now;
        m.ldown = true; m.lpress = true; m.lx = m.x; m.ly = m.y; m.ldist = 0;
      }
      if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (I.onGesture) I.onGesture();
      e.preventDefault();
    });
    const up = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch0 = 0;
      if (e.button === 2) { if (m.rdown) { m.rdown = false; m.rrelease = true; } }
      else if (e.button === 1) m.mdown = false;
      else if (m.ldown) { m.ldown = false; m.lrelease = true; }
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") m.inside = false; });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("wheel", (e) => { m.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  };

  I.poll = function (dt) {
    const pad = I.pad;
    pad.pressed.clear();
    let gp = null;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (!gp) { pad.connected = false; pad.buttons = []; pad.lx = pad.ly = pad.rx = pad.ry = 0; return; }
    pad.connected = true;
    const b = gp.buttons.map((x) => x.pressed || x.value > 0.5);
    for (let i = 0; i < b.length; i++) if (b[i] && !pad.prev[i]) pad.pressed.add(i);
    pad.prev = b; pad.buttons = b;
    const dz = (v) => (Math.abs(v) > 0.2 ? v : 0);
    pad.lx = dz(gp.axes[0] || 0); pad.ly = dz(gp.axes[1] || 0); pad.rx = dz(gp.axes[2] || 0); pad.ry = dz(gp.axes[3] || 0);
    if (pad.pressed.size || pad.lx || pad.ly) { I.lastDevice = "pad"; if (pad.pressed.size && I.onGesture) I.onGesture(); }
    // the left stick moves a cursor; A = left click, B = right click (order)
    if (pad.lx || pad.ly) {
      const l = Math.min(1, Math.hypot(pad.lx, pad.ly)), sp = 800 * l * l;
      I.m.x = U.clamp(I.m.x + pad.lx * sp * dt, 0, U.W); I.m.y = U.clamp(I.m.y + pad.ly * sp * dt, 0, U.H); I.m.moved = true;
    }
    if (pad.pressed.has(0)) { I.m.lpress = I.m.lrelease = true; I.m.lx = I.m.x; I.m.ly = I.m.y; I.m.ldist = 0; }
    if (pad.pressed.has(1)) { I.m.rpress = I.m.rrelease = true; I.m.rx = I.m.x; I.m.ry = I.m.y; I.m.rdist = 0; }
  };
  I.key = (code) => I.pressed.has(code);
  I.held = (code) => I.keys.has(code);
  I.padHit = (i) => I.pad.pressed.has(i);

  I.endFrame = function () {
    I.pressed.clear();
    const m = I.m;
    m.lpress = m.lrelease = m.rpress = m.rrelease = m.moved = m.dbl = m.cancel = false;
    m.wheel = 0; m.panX = 0; m.panY = 0; m.midX = 0; m.midY = 0; m.pinch = 1;
  };
})(window.AS);
