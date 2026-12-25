/* DINO HAVEN: the music. An orchestra of samples plays the pieces live from their notes (music/orchestra.js, written by source/build.sh).
   A worker renders ahead in short blocks, so the music goes on evenly while the game is busy, and it can change at any moment. */
"use strict";

(function (XA) {
  const A = XA.Audio, Store = XA.Store;
  const BLOCK = 0.5, AHEAD = 2.5;                      // seconds
  const DRAMA = { storm: 1, escape: 1 };
  const HOLD = 7;                                      // a storm or an escape is heard at least this long
  // seconds: how long the old piece takes to fade, how long the new one takes to come in
  const FADE = { storm: [0.7, 0.02], escape: [0.35, 0.02], relief: [2.6, 1.2], park: [2.5, 0.8], title: [1.2, 0.05], won: [0.8, 0.02], lost: [1.5, 1] };

  let worker = null, ready = false, want = null, now = null, since = 0, decks = [], ids = 0;

  /* ---------- the worker: the sound generator (WebAssembly), one deck per piece ---------- */
  function engine() {
    let M, text = new TextDecoder(), enc = new TextEncoder();
    const mem = () => new Uint8Array(M.memory.buffer);
    const put = (b) => { const p = M.take(b.length); mem().set(b, p); return p; };
    const str = (s) => put(enc.encode(s + "\0"));
    const get = (p) => { const m = mem(); let e = p; while (m[e]) e++; return text.decode(m.slice(p, e)); };
    const bytes = (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return b; };
    const say = {
      async start({ data, rate }) {
        const mod = await WebAssembly.compile(bytes(data.wasm)), imp = {};
        for (const i of WebAssembly.Module.imports(mod)) (imp[i.module] = imp[i.module] || {})[i.name] = (a, b) => {
          if (i.name === "proc_exit") throw new Error("the sound generator stopped");
          if (i.name === "environ_sizes_get") { const v = new DataView(M.memory.buffer); v.setUint32(a, 0, true); v.setUint32(b, 0, true); }
          return i.name.startsWith("environ") ? 0 : 8;
        };
        M = (await WebAssembly.instantiate(mod, imp)).exports; M._initialize(); M.setup(rate);
        for (const n in data.files) { const b = n.endsWith(".ogg") ? bytes(data.files[n]) : enc.encode(data.files[n]), p = put(b), q = str(n); M.file(q, p, b.length); M.give(p); M.give(q); }
        const q = str("relief.orc"), e = str(""); M.load(0, q, e); M.give(q); M.give(e);      // unpacks the samples; this deck keeps them
        postMessage({ ready: true });
      },
      open({ id, deck, name, mark }) {
        const q = str(name + ".orc"), m = str(""); const ok = M.load(deck, q, m); M.give(q); M.give(m);
        if (!ok) throw new Error(get(M.message()));
        const marks = get(M.marks(deck)).trim().split("\n").filter(Boolean).map((l) => { const [n, t] = l.split(" "); return { n, t: +t }; });
        if (mark != null && marks.length) { const g = str(marks[mark % marks.length].n); M.go(deck, g); M.give(g); }
        postMessage({ id, marks });
      },
      block({ id, deck, n }) {
        const p = M.render(deck, n);
        if (!p) { postMessage({ id, end: true }); return; }
        const s = new Float32Array(M.memory.buffer, p, 2 * n), l = s.slice(0, n), r = s.slice(n);
        postMessage({ id, l, r, place: M.place(deck) }, [l.buffer, r.buffer]);
      },
      close({ deck }) { M.drop(deck); },
    };
    onmessage = (e) => { Promise.resolve().then(() => say[e.data.do](e.data)).catch((x) => postMessage({ error: String((x && x.message) || x) })); };
  }

  /* ---------- decks ---------- */
  const free = () => { for (let d = 1; d < 6; d++) if (!decks.some((x) => x.deck === d)) return d; return 0; };
  function fadeOut(d, sec) {
    if (d.dying) return;
    const t = A.ctx.currentTime, g = d.gain.gain;
    d.dying = t + sec + 0.05;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); }
    g.linearRampToValueAtTime(0, t + sec);
  }
  function open(name, fade, mark) {
    const deck = free(); if (!deck) return null;
    const d = { id: ++ids, deck, name, fade, gain: A.ctx.createGain(), frame: 0, asked: 1, src: [], marks: [], part: -1 };
    d.gain.gain.value = 0; d.gain.connect(A.musicBus); decks.push(d);
    worker.postMessage({ do: "open", id: d.id, deck, name, mark });
    ask(d); return d;
  }
  function ask(d) { d.asked++; worker.postMessage({ do: "block", id: d.id, deck: d.deck, n: Math.round(BLOCK * A.ctx.sampleRate) }); }
  function block(d, m) {
    const ctx = A.ctx, sr = ctx.sampleRate, n = m.l.length, first = Math.ceil((ctx.currentTime + 0.03) * sr);
    if (!d.frame) {
      const t = first / sr; d.frame = first;
      if (!d.dying) { d.gain.gain.setValueAtTime(0, t); d.gain.gain.linearRampToValueAtTime(1, t + d.fade); }
    } else if (d.frame < first) d.frame = first;       // the page was asleep
    const b = ctx.createBuffer(2, n, sr); b.getChannelData(0).set(m.l); b.getChannelData(1).set(m.r);
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(d.gain); s.start(d.frame / sr);
    s.onended = () => { s.disconnect(); d.src = d.src.filter((x) => x !== s); };
    d.src.push(s); d.frame += n;
    if (d.name === "relief" && !d.leave && m.place > 17) d.leave = d.frame / sr;      // its last chord
    if (d.name === "park" && d.marks.length) {         // remember the part, the next game begins with the one after it
      let k = d.marks.length - 1; while (k > 0 && d.marks[k].t > m.place) k--;
      if (k !== d.part) { d.part = k; Store.set("musicPart", k); }
    }
  }
  function close(d) {
    for (const s of d.src) { s.onended = null; try { s.stop(); } catch (e) { /* already over */ } s.disconnect(); }
    d.gain.disconnect(); worker.postMessage({ do: "close", deck: d.deck }); decks = decks.filter((x) => x !== d);
  }

  /* ---------- what is to be heard ---------- */
  function change(name) {
    if (!free()) return;
    const [out, inn] = FADE[name] || [1, 1];
    for (const d of decks) fadeOut(d, out);
    now = name; since = A.ctx.currentTime;
    open(name, inn, name === "park" ? Store.get("musicPart", -1) + 1 : null);
  }
  function tick() {
    if (!ready || A.ctx.state !== "running") return;
    const t = A.ctx.currentTime;
    for (const d of decks.slice()) {
      if (d.dying) { if (t > d.dying) close(d); continue; }
      if (d.leave && t > d.leave) { if (now === "relief") change("park"); continue; }
      if (d.end) { if (t > d.frame / A.ctx.sampleRate) fadeOut(d, 0.1); } else if (!d.asked && d.frame / A.ctx.sampleRate - t < AHEAD) ask(d);
    }
    if (want === now || (now === "relief" && want === "park")) return;
    if (DRAMA[now] && (want === "park" || want === "storm")) { if (t - since >= HOLD) change(want === "park" ? "relief" : want); return; }
    change(want);
  }

  A.playSong = function (name) { want = name; };
  A.startMusic = function () {
    if (!window.Worker || !window.WebAssembly) return;
    const go = () => {
      const data = XA.ORCHESTRA; delete XA.ORCHESTRA;
      const url = URL.createObjectURL(new Blob(["(" + engine + ")()"], { type: "text/javascript" }));
      worker = new Worker(url); URL.revokeObjectURL(url);
      worker.onmessage = (e) => {
        const m = e.data;
        if (m.ready) { ready = true; return; }
        if (m.error) { console.warn("music: " + m.error); return; }
        const d = decks.find((x) => x.id === m.id); if (!d) return;
        d.asked--;
        if (m.marks) d.marks = m.marks; else if (m.end) d.end = true; else block(d, m);
      };
      worker.onerror = (e) => console.warn("music: " + e.message);
      worker.postMessage({ do: "start", data, rate: A.ctx.sampleRate });
      setInterval(tick, 50);
    };
    if (XA.ORCHESTRA) go(); else A.onOrchestra = go;
  };
  // the samples come after everything else, so that they do not hold up the start screen
  window.addEventListener("load", () => {
    const s = document.createElement("script"); s.src = "music/orchestra.js"; s.async = true;
    s.onload = () => { if (A.onOrchestra) A.onOrchestra(); };
    s.onerror = () => console.warn("music: music/orchestra.js is missing");
    document.body.appendChild(s);
  });
  A.music = () => ({ want, now, ready, decks: decks.map((d) => ({ name: d.name, part: d.marks[d.part] && d.marks[d.part].n, dying: !!d.dying, ahead: d.frame / (A.ctx ? A.ctx.sampleRate : 1) - (A.ctx ? A.ctx.currentTime : 0) })) });   // for tests
})(window.XA);
