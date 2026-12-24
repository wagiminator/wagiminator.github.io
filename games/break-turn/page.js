// The page around the game: unpacks and starts the engine, fetches the aircraft, plays the music, handles full screen and the mouse.
"use strict";
const btPage = (() => {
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

  // ---------- music: one piece at a time, decoded by the browser, looped without a gap or followed by the next one
  let ctx = null, master = null, now = null, want = "", level = 0.6;
  const LONG = 0.05;
  function open() {
    if (ctx || !Native) return !!ctx;
    ctx = new window.AudioContext({ latencyHint: "playback" }); master = ctx.createGain(); master.gain.value = level; master.connect(ctx.destination); return true;
  }
  function out(fade) {
    if (!now) return;
    const n = now, t = ctx.currentTime; now = null; n.gain.gain.cancelScheduledValues(t); n.gain.gain.setTargetAtTime(0, t, Math.max(fade, LONG) / 4);
    n.src.onended = null; try { n.src.stop(t + Math.max(fade, LONG) * 1.5); } catch (e) { /* already over */ }
    n.src.onended = () => { n.gain.disconnect(); n.src.buffer = null; };
  }
  async function music(name, fade, loop) {
    if (name === want && (now || name)) return;
    want = name; if (!open()) return;
    out(fade); if (!name) return;
    try {
      const r = await fetch(`music/${name}.ogg`); if (!r.ok) throw new Error(r.status);
      const raw = await r.arrayBuffer(); if (want !== name) return;
      const buf = await ctx.decodeAudioData(raw); if (want !== name) return;
      const src = ctx.createBufferSource(), gain = ctx.createGain(), t = ctx.currentTime;
      src.buffer = buf; src.loop = loop; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + Math.max(fade, LONG)); src.connect(gain).connect(master); src.start(); now = { src, gain };
      if (!loop) src.onended = () => { if (want === name) { now = null; want = ""; if (api.onsong) api.onsong(name); } };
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

  // ---------- the mouse: caught while flying; where the browser refuses, the next click catches it
  let held = false, tries = 0;
  const caught = () => document.pointerLockElement === $("canvas");
  const hint = () => { $("mouse").hidden = !held || caught() || pad(); };
  const pad = () => navigator.getGamepads && [...navigator.getGamepads()].some(p => p && p.connected);
  function grab(on) { held = on; clearTimeout(tries); if (on) tries = setTimeout(hint, 700); else hint(); }
  const catchIt = () => { if (held && !caught()) { const p = $("canvas").requestPointerLock(); if (p && p.catch) p.catch(() => {}); } };
  window.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") catchIt(); }, true);
  document.addEventListener("pointerlockchange", () => { if (held && !caught()) { held = false; away(); } hint(); });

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
  let engine = null;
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
  // ---------- files of aircraft, nations and landscapes: fetched and unpacked beside the game
  const packs = {};
  let fetcher = null;
  function work() {      // runs in a worker
    onmessage = async e => {
      const { name, url } = e.data;
      for (let t = 0; t < 3; t++) {
        try {
          const r = await fetch(url); if (!r.ok) throw new Error(r.status);
          const all = +r.headers.get("Content-Length") || 1.7e6, rd = r.body.getReader(), parts = []; let got = 0;
          for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; postMessage({ name, part: got / all }); }
          let body = new Blob(parts); const head = new Uint8Array(await body.slice(0, 2).arrayBuffer());
          if (head[0] === 0x1f && head[1] === 0x8b) body = await new Response(body.stream().pipeThrough(new DecompressionStream("gzip"))).blob();
          const data = await body.arrayBuffer(); postMessage({ name, data }, [data]); return;
        } catch (x) { if (t < 2) await new Promise(ok => setTimeout(ok, 800)); else postMessage({ name, error: String(x) }); }
      }
    };
  }
  function pack(name) {
    if (!fetcher) {
      fetcher = new Worker(URL.createObjectURL(new Blob([`(${work})()`], { type: "text/javascript" })));
      fetcher.onmessage = e => {
        const m = e.data;
        if (m.part) packs[m.name] = Math.min(0.97, m.part);
        else if (m.data) { engine.copyToFS(`/packs/${m.name}.pck`, m.data); packs[m.name] = 1; api.onpack(m.name, true); }
        else { console.error(m.name, m.error); packs[m.name] = 0; api.onpack(m.name, false); }
      };
    }
    packs[name] = 0; fetcher.postMessage({ name, url: new URL(`data/${name}.pck.gz`, location.href).href });
  }
  function loaded(names) { const l = names.split(","); return l.reduce((a, n) => a + (packs[n] || 0), 0) / l.length; }

  const LINES = ["Chocks away …", "Warming up the engines …", "Checking the guns …", "Polishing the canopy …", "Calling the tower …", "Cleared for take-off …"];
  function progress(a, b) {
    if (!b) return;
    const p = Math.min(1, a / b); $("bar").firstElementChild.style.width = p * 100 + "%"; $("bar").setAttribute("aria-valuenow", Math.round(p * 100));
    $("say").textContent = p >= 1 ? "Contact!" : LINES[Math.floor(p * LINES.length)];
  }
  function fail(text) { $("cover").classList.remove("gone"); $("cover").classList.add("bad"); $("say").textContent = text; }
  function ready() { $("cover").classList.add("gone"); setTimeout(() => $("cover").classList.contains("bad") || $("cover").remove(), 700); $("canvas").focus(); }

  function start(sizes) {
    if (matchMedia("(hover: none) and (pointer: coarse)").matches) $("hint").hidden = false;
    if (!window.WebAssembly || !window.DecompressionStream || typeof Engine === "undefined" || Engine.getMissingFeatures({ threads: false }).length) {
      fail("This browser cannot start the game. It needs WebGL 2 and a current version of Chrome, Edge, Firefox or Safari."); return;
    }
    window.fetch = (u, o) => typeof u === "string" && u in sizes ? unpack(u) : plain(u, o);
    engine = new Engine({ args: [], canvas: $("canvas"), canvasResizePolicy: 2, executable: "engine/godot", mainPack: "data/game.pck", fileSizes: sizes, focusCanvas: true, experimentalVK: false, ensureCrossOriginIsolationHeaders: false, gdextensionLibs: [] });
    engine.startGame({ onProgress: progress }).catch(e => { console.error(e); fail("The flight had to be cancelled: the game could not be loaded. Please reload the page."); });
  }

  const api = { start, ready, awake, music: (n, f, l) => { music(n, f, l); }, volume, full, grab, pack, loaded, onfull: null, onaway: null, onsong: null, onpack: null, query: () => location.search.slice(1) };
  return api;
})();
window.btPage = btPage;
