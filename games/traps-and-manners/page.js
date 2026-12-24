// The page around the game: unpacks and starts the engine, plays the music and handles full screen.
"use strict";
const tamPage = (() => {
  const $ = id => document.getElementById(id);

  // ---------- sound: every context is woken by the first key or click and sleeps while the tab is hidden
  const contexts = [];
  const Native = window.AudioContext;
  if (Native) window.AudioContext = class extends Native { constructor(o) { super(o); contexts.push(this); } };
  const wake = () => { if (!document.hidden) for (const c of contexts) if (c.state !== "running" && c.state !== "closed") c.resume().catch(() => {}); };
  for (const e of ["pointerdown", "pointerup", "keydown", "touchend"]) window.addEventListener(e, wake, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) for (const c of contexts) { if (c.state === "running") c.suspend().catch(() => {}); }
    else wake();
  });

  // ---------- music: one piece at a time, decoded by the browser, looped without a gap
  let ctx = null, master = null, now = null, want = "", level = 0.6;
  const LONG = 0.05;
  function open() {
    if (ctx || !Native) return !!ctx;
    ctx = new window.AudioContext({ latencyHint: "playback" }); master = ctx.createGain(); master.gain.value = level; master.connect(ctx.destination); return true;
  }
  function out(fade) {
    if (!now) return;
    const n = now, t = ctx.currentTime; now = null; n.gain.gain.cancelScheduledValues(t); n.gain.gain.setTargetAtTime(0, t, Math.max(fade, LONG) / 4);
    try { n.src.stop(t + Math.max(fade, LONG) * 1.5); } catch (e) { /* already over */ }
    n.src.onended = () => { n.gain.disconnect(); n.src.buffer = null; };
  }
  async function music(name, fade) {
    if (name === want && (now || name)) return;
    want = name; if (!open()) return;
    out(fade); if (!name) return;
    try {
      const r = await fetch(`music/${name}.ogg`); if (!r.ok) throw new Error(r.status);
      const raw = await r.arrayBuffer(); if (want !== name) return;
      const buf = await ctx.decodeAudioData(raw); if (want !== name) return;
      const src = ctx.createBufferSource(), gain = ctx.createGain(), t = ctx.currentTime;
      src.buffer = buf; src.loop = true; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + Math.max(fade, LONG)); src.connect(gain).connect(master); src.start(); now = { src, gain };
    } catch (e) { console.warn("No music:", name, e); }
  }
  function volume(v) { level = v; if (ctx) master.gain.setTargetAtTime(v, ctx.currentTime, 0.12); }

  // ---------- full screen; Esc stays with the game where the browser allows it
  const root = document.documentElement;
  function full(on) {
    if (on && !document.fullscreenElement) {
      const p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: "hide" });
      if (p) p.then(() => navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock(["Escape"])).catch(() => api.onfull && api.onfull(false));
    } else if (!on && document.fullscreenElement) document.exitFullscreen();
  }
  document.addEventListener("fullscreenchange", () => { if (api.onfull) api.onfull(!!document.fullscreenElement); });

  // ---------- the screen stays on while playing; the browser takes this back when the tab is hidden
  let awakeWanted = false, lock = null, asking = false;
  async function keep() {
    if (!navigator.wakeLock || asking) return;
    if (awakeWanted && !document.hidden && !lock) {
      asking = true;
      try { const l = await navigator.wakeLock.request("screen"); lock = l; l.addEventListener("release", () => { if (lock === l) lock = null; }); }
      catch (e) { setTimeout(keep, 5000); }
      asking = false;
    }
    if (!awakeWanted && lock) { const l = lock; lock = null; l.release().catch(() => {}); }
  }
  function awake(on) { awakeWanted = on; keep(); }
  document.addEventListener("visibilitychange", keep);

  // ---------- another window or tab: the game takes a break
  const away = () => { if (api.onaway) api.onaway(); };
  window.addEventListener("blur", away);
  document.addEventListener("visibilitychange", () => { if (document.hidden) away(); });

  // ---------- loading: engine and data are stored compressed
  const plain = window.fetch.bind(window);
  async function unpack(url) {
    const r = await plain(url + ".gz"); if (!r.ok) return r;
    const type = url.endsWith(".wasm") ? "application/wasm" : "application/octet-stream", rd = r.body.getReader(), first = await rd.read();
    const body = new ReadableStream({
      start(c) { if (first.value) c.enqueue(first.value); },
      async pull(c) { const { done, value } = await rd.read(); if (done) c.close(); else c.enqueue(value); },
      cancel(e) { return rd.cancel(e); }
    });
    const packed = first.value && first.value[0] === 0x1f && first.value[1] === 0x8b;      // some servers unpack .gz themselves
    return new Response(packed ? body.pipeThrough(new DecompressionStream("gzip")) : body, { headers: { "Content-Type": type } });
  }
  const LINES = ["The invitations are being sent out …", "The butler is polishing the silver …", "Noses are being powdered …", "The champagne is on ice …", "Somebody is spreading marbles on the parquet …", "The carriages are arriving …"];
  function progress(a, b) {
    if (!b) return;
    const p = Math.min(1, a / b); $("bar").firstElementChild.style.width = p * 100 + "%"; $("bar").setAttribute("aria-valuenow", Math.round(p * 100));
    $("say").textContent = p >= 1 ? "The door opens …" : LINES[Math.floor(p * LINES.length)];
  }
  function fail(text) { $("cover").classList.remove("gone"); $("cover").classList.add("bad"); $("say").textContent = text; }
  function ready() { $("cover").classList.add("gone"); setTimeout(() => $("cover").classList.contains("bad") || $("cover").remove(), 700); $("canvas").focus(); }

  function start(sizes) {
    if (matchMedia("(hover: none) and (pointer: coarse)").matches) $("hint").hidden = false;
    if (!window.WebAssembly || !window.DecompressionStream || typeof Engine === "undefined" || Engine.getMissingFeatures({ threads: false }).length) {
      fail("This browser cannot start the game. It needs WebGL 2 and a current version of Chrome, Edge, Firefox or Safari."); return;
    }
    window.fetch = (u, o) => typeof u === "string" && u in sizes ? unpack(u) : plain(u, o);
    const engine = new Engine({ args: [], canvas: $("canvas"), canvasResizePolicy: 2, executable: "engine/godot", mainPack: "data/game.pck", fileSizes: sizes, focusCanvas: true, experimentalVK: false, ensureCrossOriginIsolationHeaders: false, gdextensionLibs: [] });
    engine.startGame({ onProgress: progress }).catch(e => { console.error(e); fail("The party had to be cancelled: the game could not be loaded. Please reload the page."); });
  }

  const api = { start, ready, awake, music: (n, f) => { music(n, f); }, volume, full, onfull: null, onaway: null, query: () => location.search.slice(1) };
  return api;
})();
window.tamPage = tamPage;
