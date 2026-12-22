// Gamepad: walking, looking and shooting, a focus frame that moves through the menus, and the names of the buttons
// for the texts on the screen. The game asks poll() once per frame; the last device used decides which names are shown.
import { clamp } from "./noise.js";

const $ = (id) => document.getElementById(id);
// buttons of the standard layout
const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const XBOX = { A: "A", B: "B", X: "X", Y: "Y", LB: "LB", RB: "RB", LT: "LT", RT: "RT", BACK: "View", START: "Menu", L3: "L3", R3: "R3" };
const SONY = { A: "✕", B: "○", X: "□", Y: "△", LB: "L1", RB: "R1", LT: "L2", RT: "R2", BACK: "Share", START: "Options", L3: "L3", R3: "R3" };
// keys of the keyboard and what takes their place on the gamepad
const KEYS = { E: "A", R: "X", B: "LB", T: "Y", M: "BACK", ESC: "START" };
const DPAD = { H: "D-pad ↑", Z: "D-pad ↓", G: "D-pad ←", X: "D-pad →" };

let active = false, names = XBOX;
export const padActive = () => active;
export const btn = (b) => names[b] || b;
// the name of a control for a text: the key, or the button while the gamepad is in use
export const keyName = (k) => (!active ? k : DPAD[k] || btn(KEYS[k] || k));
// texts of the data tables speak of keys
export const keyText = (t) => (!active ? t : t.replace(/\b([Hh]old) (E|B)\b/g, (_, h, k) => `${h} ${keyName(k)}`));

const curve = (x, y) => { const m = Math.hypot(x, y), d = 0.14; if (m < d) return [0, 0, 0]; const v = Math.min(1, (m - d) / (0.96 - d)); return [x / m, y / m, v]; };

export class Pad {
  constructor(game) {
    this.g = game; this.prev = []; this.rep = {};
    this.lx = 0; this.lz = 0; this.run = false; this.crouch = false; this.aim = false; this.bino = false;
    this.el = null; this.rect = null; this.sig = ""; this.head = "";
    const mouse = () => this.use(false);
    addEventListener("mousedown", mouse, true); addEventListener("keydown", mouse, true); addEventListener("wheel", mouse, { capture: true, passive: true });
    // in a menu a real movement of the mouse takes over, a slight jolt does not
    addEventListener("mousemove", (e) => { if (active && (this.menu() || document.pointerLockElement) && Math.hypot(e.movementX, e.movementY) > 4) this.use(false); }, true);
    addEventListener("gamepaddisconnected", () => { if (active) { this.g.pause(); this.release(); this.prev = []; } });
  }
  release() { this.lx = this.lz = 0; this.run = this.aim = this.bino = false; }
  use(on) {
    if (on === active) return;
    active = on; document.body.classList.toggle("pad", on);
    if (!on) { this.release(); this.crouch = false; this.unmark(); this.g.sampling = null; }
    this.g.deviceChanged();
  }
  rumble(strong, weak, ms) {
    const a = active && this.g.opts.rumble && this.gp && this.gp.vibrationActuator;
    if (a && a.playEffect) { try { const p = a.playEffect("dual-rumble", { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not supported */ } }
  }

  // the line at the lower edge of a menu
  hint() {
    const el = $("padhint"), r = active && this.menu(), tabs = r && r.querySelector(".tabs");
    el.classList.toggle("hidden", !r);
    if (r) el.textContent = `${btn("A")} select` + (r.id === "title" ? "" : ` · ${btn("B")} back${tabs ? ` · ${btn("LB")} ${btn("RB")} tabs` : ""} · right stick scrolls`);
  }
  lodgeHint() {
    // browsers may keep the sound off until the page has been clicked once
    const c = this.g.audio.ctx;
    if (c && c.state === "suspended") return "The browser keeps the sound off until you click once or press a key";
    return `Left stick walks · right stick looks · ${btn("A")} uses · ${btn("START")} menu`;
  }

  poll(dt) {
    let gp = null;
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    // with several gamepads the one that is being used counts
    for (const p of list) if (p && p.connected !== false && p.buttons.length >= 10) { if (!gp || p.buttons.some((b) => b.pressed)) gp = p; }
    this.gp = gp;
    if (!gp || !document.hasFocus()) { this.release(); this.prev = []; return; }
    const now = gp.buttons.map((b) => b.pressed || b.value > 0.4), first = this.prev.length === 0;
    const hit = (b) => now[b] && !this.prev[b] && !first, off = (b) => !now[b] && this.prev[b];
    const L = curve(gp.axes[0] || 0, gp.axes[1] || 0), R = curve(gp.axes[2] || 0, gp.axes[3] || 0);
    if (now.some((v, i) => v && !this.prev[i] && !first) || L[2] > 0.25 || R[2] > 0.25) { names = /sony|playstation|dualshock|dualsense|054c/i.test(gp.id) ? SONY : XBOX; this.use(true); }
    if (active) {
      if (now.some((v, i) => v && !this.prev[i])) this.g.audio.resume();
      if (this.menu()) { this.release(); this.menuInput(dt, hit, now, L, R); }
      else this.playInput(dt, hit, off, now, L, R);
    }
    this.prev = now;
    const m = active ? this.menu() : null, h = m ? m.id + !!m.querySelector(".tabs") : "";
    if (h !== this.hinted) { this.hinted = h; this.hint(); }
  }

  /* ---------- in the lodge and on the hunt ---------- */
  playInput(dt, hit, off, now, L, R) {
    const g = this.g, P = g.player;
    this.unmark();
    this.lx = L[0] * L[2]; this.lz = L[1] * L[2];
    const hunt = g.state === "hunt", lodge = g.state === "lodge";
    if (!hunt && !lodge || g.jumping) { this.release(); return; }
    // running: click the stick; it ends when she stops, aims or crouches
    if (hit(B.L3)) { this.run = !this.run; if (this.run) this.crouch = false; }
    if (L[2] < 0.2) this.run = false;
    this.aim = hunt && now[B.LT]; this.bino = hunt && now[B.LB];
    if (this.aim || this.bino) this.run = false;
    // looking: slower the closer the picture
    const fov = hunt ? g.world.camera.fov : 62, v = Math.pow(R[2], 2.1) * 2.7 * g.opts.stick * Math.pow(fov / 62, 1.05) * (hunt ? this.friction() : 1) * dt;
    if (v > 0 && (lodge || P.alive)) (lodge ? g.lodge : P).turn(R[0] * v, R[1] * v * 0.8 * (g.opts.invY ? -1 : 1));
    if (hit(B.START)) { if (hunt) g.pause(); else g.openMenu(); return; }
    if (lodge) { if (hit(B.A)) g.useStation(g.lodge.focus()); return; }
    if (off(B.A)) g.sampling = null;
    if (!P.alive) return;
    const X = g.exp;
    if (hit(B.RT)) X.shoot();
    if (hit(B.A)) { g.interact(); if (g.state !== "hunt") return; }
    if (hit(B.B)) { this.crouch = !this.crouch; if (this.crouch) this.run = false; }
    if (hit(B.X)) P.reload();
    if (hit(B.Y)) X.lure();
    if (hit(B.RB)) P.cycleWeapon(1);
    if (hit(B.BACK)) g.toggleMap();
    if (P.cur === "camera" && P.aim > 0.5) {
      const z = (now[B.UP] ? 1 : 0) - (now[B.DOWN] ? 1 : 0);
      if (z) P.camZoom = clamp(P.camZoom * Math.exp(z * dt * 1.4), 1, 3);
      return;
    }
    if (hit(B.UP)) X.medkit();
    if (hit(B.DOWN)) X.callAnchor();
    if (hit(B.LEFT)) X.toggleStand();
    if (hit(B.RIGHT)) X.flare();
  }
  // while aiming, the view turns a little slower as it passes over an animal
  friction() {
    const g = this.g, P = g.player;
    if (P.aim < 0.5) return 1;
    const cam = g.world.camera, f = cam.getWorldDirection(this._f || (this._f = cam.position.clone()));
    for (const d of g.dinos) {
      if (!d.alive) continue;
      const x = d.pos.x - cam.position.x, y = d.pos.y + d.H * 0.5 - cam.position.y, z = d.pos.z - cam.position.z, n = Math.hypot(x, y, z);
      if (n > 400 || n < 3) continue;
      const dot = (x * f.x + y * f.y + z * f.z) / n;
      if (dot > 0 && Math.sqrt(Math.max(0, 1 - dot * dot)) * n < d.L * 0.4) return 0.55;
    }
    return 1;
  }

  /* ---------- menus: the frame moves to the next button in the direction pressed ---------- */
  menu() {
    const t = $("title");
    if (!t.classList.contains("gone")) return t.classList.contains("ready") ? t : null;
    return this.g.panelOpen ? $("panel") : null;
  }
  buttons(root) { return [...root.querySelectorAll("button")].filter((b) => !b.disabled && b.offsetParent !== null); }
  sign(b) { return b.id || [...b.attributes].filter((a) => a.name.startsWith("data-")).map((a) => a.name + a.value).join(" ") || b.className; }
  unmark() { if (this.el) this.el.classList.remove("pf"); this.el = null; this.root = null; }
  mark(b, show) {
    if (this.el) this.el.classList.remove("pf");
    this.el = b; if (!b) return;
    b.classList.add("pf"); this.sig = this.sign(b);
    if (show) b.scrollIntoView({ block: "nearest" });
    const r = b.getBoundingClientRect(); this.rect = [r.left + r.width / 2, r.top + r.height / 2];
  }
  // a new panel starts at its tab or its main button; a redrawn one keeps the place
  refocus(root) {
    const list = this.buttons(root), head = root.id + (root.querySelector("h1") || root).textContent.slice(0, 40);
    let b = null;
    if (head === this.head && this.rect) {
      if (this.scroll != null) root.scrollTop = this.scroll;
      const near = (x) => { const r = x.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - this.rect[0], r.top + r.height / 2 - this.rect[1]); };
      b = list.find((x) => this.sign(x) === this.sig) || list.slice().sort((p, q) => near(p) - near(q))[0];
    } else b = root.querySelector(".tabs .on") || list.find((x) => x.classList.contains("go")) || list[0];
    this.head = head; this.root = root; this.scroll = null;
    this.mark(b, false);
  }
  move(root, dx, dy) {
    const list = this.buttons(root), c = this.el.getBoundingClientRect();
    let best = null, bs = 1e9;
    for (const b of list) {
      if (b === this.el) continue;
      const r = b.getBoundingClientRect();
      const along = dy ? (dy > 0 ? r.top - c.bottom : c.top - r.bottom) : dx > 0 ? r.left - c.right : c.left - r.right;
      if (along < -6) continue;
      const gap = dy ? Math.max(0, r.left - c.right, c.left - r.right) : Math.max(0, r.top - c.bottom, c.top - r.bottom);
      if (dx && gap > 4) continue;                 // sideways only within the row
      const mid = dy ? Math.abs(r.left + r.width / 2 - c.left - c.width / 2) : Math.abs(r.top + r.height / 2 - c.top - c.height / 2);
      const s = Math.max(0, along) + gap * 0.6 + mid * 0.12;
      if (s < bs) { bs = s; best = b; }
    }
    // text without buttons scrolls; the frame follows when its button comes near
    if (dy) {
      const H = root.clientHeight, top = root.getBoundingClientRect().top, r = best && best.getBoundingClientRect();
      if (!best || (dy > 0 ? r.top - top > H * 1.35 : top - r.bottom > H * 0.35)) { root.scrollTop += dy * H * 0.3; return; }
    }
    if (best) this.mark(best, true);
  }
  back() {
    const g = this.g, p = $("panel");
    if (!$("title").classList.contains("gone")) return;
    const b = p.querySelector(".close") || p.querySelector("#mNo") || p.querySelector("#enter") || p.querySelector("#mRes") || p.querySelector("#back");
    if (b) b.click(); else g.closePanel();
  }
  menuInput(dt, hit, now, L, R) {
    const root = this.menu();
    if (!this.el || !this.el.isConnected || this.root !== root) this.refocus(root);
    if (!this.el) return;
    if (R[2] > 0) root.scrollTop += R[1] * R[2] * 1100 * dt;
    // d-pad and left stick with key repeat
    const dirs = { u: now[B.UP] || L[1] * L[2] < -0.5, d: now[B.DOWN] || L[1] * L[2] > 0.5, l: now[B.LEFT] || L[0] * L[2] < -0.5, r: now[B.RIGHT] || L[0] * L[2] > 0.5 };
    for (const k in dirs) {
      if (!dirs[k]) { this.rep[k] = 0; continue; }
      const t0 = this.rep[k] || 0; this.rep[k] = t0 + dt;
      if (t0 === 0 || this.rep[k] > 0.42) { if (t0 > 0) this.rep[k] -= 0.12; this.move(root, k === "l" ? -1 : k === "r" ? 1 : 0, k === "u" ? -1 : k === "d" ? 1 : 0); }
    }
    const tab = (hit(B.RB) ? 1 : 0) - (hit(B.LB) ? 1 : 0), tabs = [...root.querySelectorAll(".tabs button")];
    if (tab && tabs.length) { const i = tabs.findIndex((b) => b.classList.contains("on")), b = tabs[(i + tab + tabs.length) % tabs.length]; b.click(); this.head = ""; this.refocus(root); return; }
    if (hit(B.A)) { const e = this.el; this.scroll = root.scrollTop; e.click(); if (!e.isConnected && this.menu() === root) this.refocus(root); this.scroll = null; return; }
    if (hit(B.B) || hit(B.START)) this.back();
  }
}
