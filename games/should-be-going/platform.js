/* The page under a native game that was compiled to WebAssembly: it draws on canvases, plays the sound, reads keys, pointer and gamepads and keeps the results.
   Written by _tools/cpp-web (see the README there); window.GAME in index.html says what the game is called and which fonts it uses. */
"use strict";

(function () {
  const GAME = window.GAME, W = 1280, H = 720, $ = (id) => document.getElementById(id);
  const stage = $("stage"), boot = $("boot"), bar = $("bar"), hint = $("hint");
  let X = null, U8 = null, F32 = null, F64 = null, U32 = null;                       // the program and its memory
  const views = () => { const b = X.memory.buffer; if (!U8 || U8.buffer !== b) { U8 = new Uint8Array(b); F32 = new Float32Array(b); F64 = new Float64Array(b); U32 = new Uint32Array(b); } };
  const dec = new TextDecoder(), enc = new TextEncoder();
  const str = (p, n) => { views(); return dec.decode(U8.subarray(p, p + n)); };
  const word = (s) => { views(); const b = enc.encode(s).subarray(0, 250), p = X.word_(); U8.set(b, p); U8[p + b.length] = 0; };
  const cstr = (p) => { views(); let e = p; while (U8[e]) e++; return dec.decode(U8.slice(p, e)); };

  /* ---------- files ---------- */
  const files = new Map(), images = new Map(), big = new Map();                      // name -> bytes; name -> number of the picture; name -> the size the game reckons with, if it was packed smaller
  function unpack(buf) { const n = new DataView(buf).getUint32(0, true), list = JSON.parse(dec.decode(new Uint8Array(buf, 4, n))), out = new Map(); for (const k in list) { out.set(k, new Uint8Array(buf, 4 + n + list[k][0], list[k][1])); if (list[k][2]) big.set(k, [list[k][2], list[k][3]]); } return out; }
  let loaded = 0;
  async function get(url) {
    const r = await fetch(url); if (!r.ok) throw new Error(url + ": " + r.status);
    if (!r.body || !r.body.getReader) { const b = await r.arrayBuffer(); loaded += b.byteLength; progress(); return b; }
    const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; loaded += value.length; progress(); }
    const o = new Uint8Array(n); let at = 0; for (const p of parts) { o.set(p, at); at += p.length; } return o.buffer;
  }
  const progress = () => { bar.style.transform = "scaleX(" + Math.min(1, loaded / GAME.bytes) + ")"; };

  /* ---------- pictures and contexts ---------- */
  const pics = [], free = [], pool = [];                                             // every picture: { el, g, w, h, half }; 0 the texts, 1 the scene below them
  let g = null, depth = [], base = 0, curPath = null, curVer = -1;
  let arrow = true;                                                                  // does the game want to see the pointer?
  const colours = new Map();
  const colour = (c) => { c >>>= 0; let s = colours.get(c); if (!s) { if (colours.size > 4000) colours.clear(); s = "rgba(" + (c >>> 16 & 255) + "," + (c >>> 8 & 255) + "," + (c & 255) + "," + (c >>> 24) / 255 + ")"; colours.set(c, s); } return s; };
  const COMP = ["source-over", "lighter", "source-atop", "destination-in", "multiply", "destination-out", "copy"], CAPS = ["butt", "square", "round"], JOINS = ["miter", "miter", "miter", "bevel", "round"];
  const context = (el, soft) => el.getContext("2d", soft ? { willReadFrequently: true } : undefined);
  const ctx = (p) => p.g || (p.g = context(p.el, p.soft));
  function make(w, h, soft) {
    const k = pool.findIndex((p) => p.w === w && p.h === h && p.soft === soft); let p;
    if (k >= 0) { p = pool.splice(k, 1)[0]; const c = ctx(p); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, w, h); }
    else { const el = document.createElement("canvas"); el.width = w; el.height = h; p = { el, g: null, w, h, soft }; }
    const id = free.length ? free.pop() : pics.length; pics[id] = p; return id;
  }
  function pathOf(v, a, n) {
    const p = new Path2D();
    for (let i = a, e = a + n; i < e;) switch (v[i]) {
      case 0: p.moveTo(v[i + 1], v[i + 2]); i += 3; break;
      case 1: p.lineTo(v[i + 1], v[i + 2]); i += 3; break;
      case 2: p.quadraticCurveTo(v[i + 1], v[i + 2], v[i + 3], v[i + 4]); i += 5; break;
      case 3: p.bezierCurveTo(v[i + 1], v[i + 2], v[i + 3], v[i + 4], v[i + 5], v[i + 6]); i += 7; break;
      case 4: p.closePath(); i++; break;
      case 5: if (v[i + 3] > 0 && v[i + 4] > 0) p.ellipse(v[i + 1], v[i + 2], v[i + 3], v[i + 4], v[i + 5], v[i + 6], v[i + 7], !!v[i + 8]); i += 9; break;
      case 6: p.rect(v[i + 1], v[i + 2], v[i + 3], v[i + 4]); i += 5; break;
      default: { const x = v[i + 1], y = v[i + 2], w = v[i + 3], h = v[i + 4], r = v[i + 5]; p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); i += 6; }
    }
    return p;
  }
  // a picture that is drawn much smaller than it is comes from a copy of half its size, a quarter ...: smooth edges, and quick
  let halfBytes = 0;
  function smaller(p, device) {
    const real = p.w * (p.k || 1); if (!(device > 0) || real < device * 2) return p; if (!p.half) p.half = []; let n = 0, w = real; while (w >= device * 2 && n < 6) { w /= 2; n++; }
    while (p.half.length < n) {
      const a = p.half.length ? p.half[p.half.length - 1] : p, aw = a.w * (a.k || 1), ah = a.h * (a.k || 1), hw = Math.max(1, aw + 1 >> 1), hh = Math.max(1, ah + 1 >> 1), el = document.createElement("canvas"); el.width = hw; el.height = hh; const c = context(el); c.imageSmoothingEnabled = true; c.drawImage(a.el, 0, 0, aw, ah, 0, 0, hw, hh);
      if ((halfBytes += hw * hh * 4) > 160e6) { halfBytes = 0; for (const q of pics) if (q && q !== p) q.half = null; } p.half.push({ el, w: hw, h: hh });
    }
    return p.half[n - 1];
  }
  // a whole picture drawn smaller than it is gets a copy of exactly the size asked for, made with care, as soon as the same size is asked for twice; it can then be copied point by point.
  // The same picture may stand in the scene and on a card: up to five sizes are kept
  function exact(p, w, h) {
    const near = (a, b, t) => Math.abs(a - b) <= Math.max(1, b * t); if (!p.fit) { p.fit = []; p.wanted = []; } for (const f of p.fit) if (near(f.w, w, 0.02) && near(f.h, h, 0.02)) return f;
    const k = p.wanted.findIndex((a) => near(a, w, 0.01)); if (k < 0) { p.wanted.push(w); if (p.wanted.length > 5) p.wanted.shift(); return null; } p.wanted.splice(k, 1);
    const el = document.createElement("canvas"); el.width = Math.round(w); el.height = Math.round(h); if (!el.width || !el.height) return null; const c = context(el); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; const q = smaller(p, w); c.drawImage(q.el, 0, 0, q.w * (q.k || 1), q.h * (q.k || 1), 0, 0, el.width, el.height); const f = { el, w: el.width, h: el.height }; p.fit.push(f); if (p.fit.length > 5) p.fit.shift(); return f;
  }
  const FONT = ["Display", "Sans", "Hand", "Film"].slice(0, GAME.faces || 3); let fontOf = new WeakMap(); const widths = new Map();
  function font(f, w, s) { const k = w + " " + Math.round(s * 100) / 100 + "px " + FONT[f] + ", Symbols, sans-serif"; if (fontOf.get(g) !== k) { g.font = k; fontOf.set(g, k); } return k; }
  let measure = null, scratch = null;
  const js = {
    use(id) { const p = pics[id]; p.half = p.fit = null; g = ctx(p); },                       // what is drawn anew needs new small copies
    state(what) {
      if (what === 0) { g.save(); depth[depth.length - 1]++; } else if (what === 1) { if (depth[depth.length - 1] > 0) { g.restore(); depth[depth.length - 1]--; fontOf.delete(g); } }
      else if (what === 2) { g.save(); depth.push(0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true; g.lineCap = "butt"; g.lineJoin = "miter"; g.miterLimit = 4; g.lineWidth = 1; g.setLineDash([]); g.textBaseline = "alphabetic"; fontOf.delete(g); }
      else { let n = depth.pop() + 1; while (n-- > 0) g.restore(); fontOf.delete(g); }
    },
    tf(a, b, c, d, e, f) { g.setTransform(a, b, c, d, e, f); },
    alpha(a) { g.globalAlpha = a < 0 ? 0 : a > 1 ? 1 : a; },
    comp(o) { g.globalCompositeOperation = COMP[o]; },
    smooth(on) { g.imageSmoothingEnabled = !!on; },
    color(stroke, c) { if (stroke) g.strokeStyle = colour(c); else g.fillStyle = colour(c); },
    grad(stroke, radial, p, n, s) {
      views(); p >>= 3; s >>= 2; const v = F64; let q; const ok = (a) => (isFinite(a) ? a : 0);
      q = radial ? g.createRadialGradient(ok(v[p]), ok(v[p + 1]), Math.max(0, ok(v[p + 2])), ok(v[p + 3]), ok(v[p + 4]), Math.max(0, ok(v[p + 5]))) : g.createLinearGradient(ok(v[p]), ok(v[p + 1]), ok(v[p + 2]), ok(v[p + 3]));
      for (let i = 0; i < n; i++, s += 5) q.addColorStop(Math.min(1, Math.max(0, F32[s])), "rgba(" + F32[s + 1] + "," + F32[s + 2] + "," + F32[s + 3] + "," + F32[s + 4] + ")");
      if (stroke) g.strokeStyle = q; else g.fillStyle = q;
    },
    line(w, cap, join) { if (w >= 0) g.lineWidth = w || 0.001; if (cap >= 0) g.lineCap = CAPS[cap]; if (join >= 0) g.lineJoin = JOINS[join]; },
    dash(p, n) { views(); g.setLineDash(Array.from(F64.subarray(p >> 3, (p >> 3) + n))); },
    path(p, n, ver) { if (ver === curVer) return; views(); curPath = pathOf(F32, p >> 2, n); curVer = ver; },
    fill(odd) { g.fill(curPath, odd ? "evenodd" : "nonzero"); },
    stroke() { g.stroke(curPath); },
    clip(x, y, w, h) { g.beginPath(); g.rect(x, y, w, h); g.clip(); },
    rect(k, x, y, w, h) { if (k === 0) g.fillRect(x, y, w, h); else if (k === 1) g.strokeRect(x, y, w, h); else g.clearRect(x, y, w, h); },
    blit(id, sx, sy, sw, sh, dx, dy, dw, dh, device) {
      const p = pics[id];
      if (GAME.exact && device > 4 && sx === 0 && sy === 0 && sw === p.w && sh === p.h && device < p.w * (p.k || 1) * 0.985 && device * device * sh / sw < 1e6) {
        const high = device * Math.abs(dh / dw), f = exact(p, device, high); if (f) {
          const m = g.getTransform(); if (m.b === 0 && m.c === 0 && m.a > 0 && m.d > 0 && Math.abs(f.w - m.a * dw) < 0.75 && Math.abs(f.h - m.d * dh) < 0.75) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(f.el, Math.round(m.a * dx + m.e), Math.round(m.d * dy + m.f)); g.setTransform(m); return; }   // neither turned nor squeezed
          g.drawImage(f.el, dx, dy, dw, dh); return; }
      }
      const q = smaller(p, device);
      if (q === p && sx === 0 && sy === 0 && sw === p.w && sh === p.h) { g.drawImage(p.el, dx, dy, dw, dh); return; }
      const kx = q === p ? p.k || 1 : q.w / p.w, ky = q === p ? p.k || 1 : q.h / p.h; if (sx < 0) { dx -= sx * dw / sw; dw += sx * dw / sw; sw += sx; sx = 0; } if (sw <= 0 || sh <= 0) return;
      g.drawImage(q.el, sx * kx, sy * ky, sw * kx, sh * ky, dx, dy, dw, dh);
    },
    imgNew(w, h, soft) { return make(w, h, !!soft); },
    imgFree(id) { const p = pics[id]; if (!p) return; pics[id] = null; free.push(id); p.half = p.fit = null; if (pool.length > 14) pool.shift(); pool.push(p); },
    has(p, n) { return images.has(str(p, n)) ? 1 : 0; },
    imgLoad(p, n, pw, ph) { const id = images.get(str(p, n)); if (id === undefined) return -1; views(); U32[pw >> 2] = pics[id].w; U32[ph >> 2] = pics[id].h; return id; },
    imgGet(id, out, w, h) {
      const p = pics[id]; let c = p.soft ? ctx(p) : null; if (!c) { if (!scratch) { scratch = document.createElement("canvas"); scratch.width = 0; } if (scratch.width < w || scratch.height < h) { scratch.width = Math.max(scratch.width, w); scratch.height = Math.max(scratch.height, h); } c = context(scratch, true); c.globalCompositeOperation = "copy"; c.drawImage(p.el, 0, 0, p.w, p.h); }
      const d = c.getImageData(0, 0, w, h).data; views(); U8.set(d, out);
    },
    imgPut(id, p, w, h) { views(); ctx(pics[id]).putImageData(new ImageData(new Uint8ClampedArray(U8.slice(p, p + w * h * 4).buffer), w, h), 0, 0); },
    imgCopy(id, w, h) { const n = make(w, h, false); ctx(pics[n]).drawImage(pics[id].el, 0, 0, w, h); return n; },
    text(what, f, w, s, align, x, y, p, n) {
      const t = str(p, n);
      if (what === 0) { const k = f + "|" + w + "|" + Math.round(s * 100) + "|" + t; let v = widths.get(k); if (v === undefined) { const old = g; g = measure; font(f, w, 100); v = g.measureText(t).width * s / 100; g = old; if (widths.size > 5000) widths.clear(); widths.set(k, v); } return v; }
      font(f, w, s); g.textAlign = align === 1 ? "center" : align === 2 ? "right" : "left"; if (what === 1) g.fillText(t, x, y); else g.strokeText(t, x, y); return 0;
    },
    metrics(f, p) { g = measure; font(f, f === 1 ? 600 : 400, 1000); const m = g.measureText("Hx"); views(); F64[p >> 3] = (m.fontBoundingBoxAscent || 900) / 1000; F64[(p >> 3) + 1] = (m.fontBoundingBoxDescent || 250) / 1000; },
    shadow(c, blur) { g.shadowColor = colour(c); g.shadowBlur = blur; },

    effect(kind, scale, a) { return window.EFFECTS && EFFECTS.draw(g, kind, scale, a) ? 1 : 0; },      // effects.js, if the game uses it
    mask(id, out, w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const k = context(c, true); k.drawImage(pics[id].el, 0, 0, w, h); const d = k.getImageData(0, 0, w, h).data; views(); for (let i = 0; i < w * h; i++) U8[out + i] = d[4 * i + 3]; },   // what is solid
    decode(p, n) { const id = images.get(str(p, n)); if (id !== undefined && pics[id].el.decode) pics[id].el.decode().catch(() => {}); },   // will be needed soon

    /* the clock, the storage, the window */
    now: () => performance.now(),
    seed: () => Math.random(),
    load(p, max) { let t = ""; try { t = localStorage.getItem(GAME.id) || ""; } catch (e) { /* no storage */ } views(); const b = enc.encode(t); if (b.length > max) return 0; U8.set(b, p); return b.length; },
    save(p, n) { try { localStorage.setItem(GAME.id, str(p, n)); } catch (e) { /* no storage */ } },
    cursor(on) { arrow = !!on; stage.style.cursor = on ? "" : "none"; },
    full(toggle) { if (toggle) fullscreen(); return document.fullscreenElement || document.webkitFullscreenElement ? 1 : 0; },

    /* sound */
    song(deck, p, n, fade) { Sound.song(deck, str(p, n).split(" ").filter(Boolean), fade); },
    gain(deck, i, v) { Sound.gain(deck, i, v); },
    sfx(p, n, vol, pan, pitch) { Sound.play(str(p, n), vol, pan, pitch); },
    hush(p, n) { Sound.hush(str(p, n)); },
    loop(p, n, v) { Sound.loop(str(p, n), v); },
    at: (deck) => Sound.at(deck),
    read(p, n, out, max) { const b = Sound.read(str(p, n)); if (!b || b.length > max) return 0; views(); U8.set(b, out); return b.length; },
  };

  /* ---------- sound: effects as they are, the music played from its notes in a worker ---------- */
  const Sound = (() => {
    const BLOCK = 0.5, AHEAD = 2;
    let ac = null, out = null, worker = null, ready = false, pack = null, ids = 0;
    const bufs = new Map(), playing = new Map(), loops = new Map(), groups = [], missing = new Set(), texts = new Map(), want = [null, null, null], level = [[], [], []], silence = () => [0, 0, 0, 0, 0]; level.forEach((_, d) => { level[d] = silence(); });
    function engine() {                                                              // runs in the worker
      let M; const text = new TextDecoder(), enc = new TextEncoder(), mem = () => new Uint8Array(M.memory.buffer), put = (b) => { const p = M.take(b.length); mem().set(b, p); return p; }, name = (s) => put(enc.encode(s + "\0"));
      const say = {
        async start({ wasm, files, rate }) {
          const mod = await WebAssembly.compile(wasm), imp = {}; for (const i of WebAssembly.Module.imports(mod)) (imp[i.module] = imp[i.module] || {})[i.name] = (a, b) => { if (i.name === "proc_exit") throw new Error("the sound stopped"); if (i.name === "environ_sizes_get") { const v = new DataView(M.memory.buffer); v.setUint32(a, 0, true); v.setUint32(b, 0, true); } return i.name.startsWith("environ") ? 0 : 8; };
          M = (await WebAssembly.instantiate(mod, imp)).exports; M._initialize(); M.setup(rate);
          for (const [n, b] of files) if (/^(sfx|voice)\//.test(n)) { const p = put(b), k = M.ogg(p, b.length); M.give(p); if (!k) continue; const ch = M.oggChannels(), v = new Int16Array(M.memory.buffer, k, M.oggFrames() * ch), pcm = v.slice(); M.give(k); postMessage({ sound: n, ch, rate: M.oggRate(), pcm }, [pcm.buffer]); }
          for (const [n, b] of files) if (/^(banks|music)\//.test(n)) { const p = put(b), q = name(n); M.file(q, p, b.length); M.give(p); M.give(q); }
          for (const [n] of files) if (n.endsWith(".bank")) { const q = name(n); M.bank(q); M.give(q); }
          postMessage({ ready: true });
        },
        open({ decks, names }) { decks.forEach((d, i) => { const q = name("music/" + names[i] + ".orc"), m = name(""); if (!M.load(d, q, m)) { const b = mem(); let e = M.message(), a = e; while (b[e]) e++; postMessage({ error: text.decode(b.slice(a, e)) }); } M.give(q); M.give(m); }); },
        block({ id, decks, n }) { const s = [], t = []; for (const d of decks) { const p = M.render(d, n); if (!p) { s.push(null); continue; } const v = new Float32Array(M.memory.buffer, p, 2 * n), l = v.slice(0, n), r = v.slice(n); s.push([l, r]); t.push(l.buffer, r.buffer); } postMessage({ id, n, s }, t); },
        close({ decks }) { decks.forEach((d) => M.drop(d)); },
      };
      onmessage = (e) => { Promise.resolve().then(() => say[e.data.do](e.data)).catch((x) => postMessage({ error: String((x && x.message) || x) })); };
    }
    function gather(m) {
      if (m.ready) { ready = true; want.forEach((w, d) => { if (w) open(d); }); return; } if (m.error) { console.warn("sound: " + m.error); return; }
      if (m.sound) { const n = m.pcm.length / m.ch, b = ac.createBuffer(2, Math.max(1, n), m.rate); for (let c = 0; c < 2; c++) { const o = b.getChannelData(c), k = Math.min(c, m.ch - 1); for (let i = 0; i < n; i++) o[i] = m.pcm[i * m.ch + k] / 32768; } bufs.set(m.sound.replace(/\.ogg$/, ""), b); return; }
      const q = groups.find((x) => x.id === m.id); if (!q) return; q.asked = false; const sr = ac.sampleRate, first = Math.ceil((ac.currentTime + 0.04) * sr);
      if (!q.frame) { q.frame = first; const t = q.zero = first / sr; q.fade.gain.setValueAtTime(0, t); if (!q.dying) q.fade.gain.linearRampToValueAtTime(1, t + q.rise); } else if (q.frame < first) { q.zero += (first - q.frame) / sr; q.frame = first; }   // the page was asleep
      if (m.s.every((x) => !x)) { q.end = true; return; }
      m.s.forEach((x, i) => { if (!x) return; const b = ac.createBuffer(2, m.n, sr); b.getChannelData(0).set(x[0]); b.getChannelData(1).set(x[1]); const s = ac.createBufferSource(); s.buffer = b; s.connect(q.part[i]); s.start(q.frame / sr); s.onended = () => { s.disconnect(); q.src.delete(s); }; q.src.add(s); }); q.frame += m.n;
    }
    function open(d) {
      const used = new Set(groups.flatMap((q) => q.decks)), names = want[d].names, decks = []; for (let i = 0; i < 16 && decks.length < names.length; i++) if (!used.has(i)) decks.push(i); if (decks.length < names.length) { setTimeout(() => { if (want[d] && want[d].names === names && !groups.some((q) => q.d === d && !q.dying)) open(d); }, 200); return; }
      const q = { id: ++ids, d, decks, frame: 0, rise: want[d].fade, fade: ac.createGain(), part: names.map((_, i) => { const v = ac.createGain(); v.gain.value = level[d][i]; return v; }), src: new Set(), asked: false, dying: 0, end: false };
      q.fade.gain.value = 0; q.fade.connect(out); q.part.forEach((v) => v.connect(q.fade)); groups.push(q); worker.postMessage({ do: "open", decks, names }); ask(q);
    }
    function ask(q) { q.asked = true; worker.postMessage({ do: "block", id: q.id, decks: q.decks, n: Math.round(BLOCK * ac.sampleRate) }); }
    function tick() {
      if (!ac || ac.state !== "running") return; const t = ac.currentTime;
      for (const q of groups.slice()) { if (q.dying ? t > q.dying : q.end && t > q.frame / ac.sampleRate) { for (const s of q.src) { s.onended = null; try { s.stop(); } catch (e) { /* over */ } s.disconnect(); } q.fade.disconnect(); worker.postMessage({ do: "close", decks: q.decks }); groups.splice(groups.indexOf(q), 1); } else if (!q.asked && !q.end && q.frame / ac.sampleRate - t < AHEAD) ask(q); }
    }
    return {
      give(files, wasm) { for (const [n, b] of files) if (/\.(cho|txt)$/.test(n)) { texts.set(n, b); files.delete(n); } pack = { files, wasm }; if (ac) this.start(); },
      start() {
        if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.connect(ac.destination); setInterval(tick, 60); } if (ac.state !== "running") ac.resume();
        if (!pack || worker || !window.Worker) return; const url = URL.createObjectURL(new Blob(["(" + engine + ")()"], { type: "text/javascript" })); worker = new Worker(url); URL.revokeObjectURL(url); worker.onmessage = (e) => gather(e.data); worker.onerror = (e) => console.warn("sound: " + e.message);
        worker.postMessage({ do: "start", wasm: pack.wasm, files: [...pack.files], rate: ac.sampleRate }); pack = null;
      },
      song(d, names, fade) { for (const q of groups) if (q.d === d && !q.dying) { const t = ac.currentTime, v = q.fade.gain, len = d ? 0.5 : 0.8; q.dying = t + len + 0.05; const now = v.value; v.cancelScheduledValues(t); v.setValueAtTime(now, t); v.linearRampToValueAtTime(0, t + len); } level[d] = silence(); want[d] = names.length ? { names, fade } : null; if (ready && want[d]) open(d); },
      gain(d, i, v) { if (level[d][i] === v) return; level[d][i] = v; for (const q of groups) if (q.d === d && !q.dying && q.part[i]) q.part[i].gain.setTargetAtTime(v, ac.currentTime, 0.015); },
      play(name, vol, pan, pitch) {
        const b = bufs.get(name); if (ready && !b) missing.add(name); if (!b || !ac || ac.state !== "running") return; let l = playing.get(name); if (!l) playing.set(name, l = []); if (l.length >= 3) { const o = l.shift(); o.onended = null; o.stop(); }
        const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.playbackRate.value = pitch; v.gain.value = vol; s.connect(v);
        if (pan) { const a = ac.createChannelSplitter(2), l = ac.createGain(), r = ac.createGain(), m = ac.createChannelMerger(2); l.gain.value = Math.min(1, 1 - pan); r.gain.value = Math.min(1, 1 + pan); v.connect(a); a.connect(l, 0); a.connect(r, 1); l.connect(m, 0, 0); r.connect(m, 0, 1); m.connect(out); } else v.connect(out);   // a balance, as in the native game
         s.onended = () => { v.disconnect(); const k = l.indexOf(s); if (k >= 0) l.splice(k, 1); }; l.push(s); s.start();
      },
      at(d) { const q = groups.find((x) => x.d === d && !x.dying); return q && q.frame && ac.state === "running" ? Math.max(0, ac.currentTime - q.zero) : -1; },   // how far the deck has come, in seconds
      read: (name) => texts.get(name),
      hush(name) { for (const s of playing.get(name) || []) { try { s.stop(); } catch (e) { /* over */ } } },
      loop(name, vol) {
        let q = loops.get(name); if (vol <= 0) { if (q) { q.v.gain.setTargetAtTime(0, ac.currentTime, 0.03); const s = q.s; setTimeout(() => { try { s.stop(); } catch (e) { /* over */ } }, 200); loops.delete(name); } return; }
        if (!q) { const b = bufs.get(name); if (!b || !ac) return; q = { s: ac.createBufferSource(), v: ac.createGain() }; q.s.buffer = b; q.s.loop = true; q.v.gain.value = 0; q.s.connect(q.v); q.v.connect(out); q.s.start(); loops.set(name, q); } q.v.gain.setTargetAtTime(vol, ac.currentTime, 0.03);
      },
      wake() { if (ac && ac.state !== "running" && !document.hidden) ac.resume(); },               // a phone call, or a game begun with the gamepad
      sleep(on) { if (!ac) return; if (on) ac.suspend(); else ac.resume(); },
      state: () => ({ ac: ac && ac.state, ready, sounds: bufs.size, missing: [...missing], groups: groups.map((q) => ({ d: q.d, n: q.decks.length, ahead: ac ? q.frame / ac.sampleRate - ac.currentTime : 0, dying: !!q.dying })), out, ctx: ac }),
    };
  })();

  /* ---------- size, full screen, a screen that stays on ---------- */
  const text = $("game"), scene = $("scene"); let box = { x: 0, y: 0, w: W }, mainCap = 3, sceneCap = 2;
  const even = (v) => Math.max(1, Math.round(v));
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight, dpr = window.devicePixelRatio || 1, k = Math.min(vw / W, vh / H), w = Math.floor(W * k), h = Math.floor(H * k), x = Math.floor((vw - w) / 2), y = Math.floor((vh - h) / 2); box = { x, y, w };
    for (const el of [text, scene]) Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    const s = Math.max(0.3, w * dpr / W), a = Math.min(s, mainCap), b = Math.min(s, sceneCap);
    for (const [i, el, q] of [[0, text, a], [1, scene, b]]) { const pw = even(W * q), ph = even(H * q); if (el.width !== pw || el.height !== ph) { el.width = pw; el.height = ph; pics[i].w = pw; pics[i].h = ph; dirty = true; } }
  }
  let dirty = true, wasFull = false;
  function fullscreen() {
    const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); wasFull = false; return; }
    const f = el.requestFullscreen || el.webkitRequestFullscreen; if (!f) return; const p = f.call(el); if (p && p.then) p.then(() => { wasFull = true; if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(["Escape"]).catch(() => {}); }).catch(() => {});
  }
  document.addEventListener("fullscreenchange", () => { resize(); if (!document.fullscreenElement && wasFull) { wasFull = false; if (X && running) X.blur(); } });   // Esc has left the full screen: the game waits
  let lock = null, asked = false;
  async function awake(on) { if (on === asked || !navigator.wakeLock) return; asked = on; try { if (on) lock = await navigator.wakeLock.request("screen"); else if (lock) { await lock.release(); lock = null; } } catch (e) { lock = null; } }

  /* ---------- keys, pointer, gamepads ---------- */
  let running = false;
  const at = (e) => [(e.clientX - box.x) * W / box.w, (e.clientY - box.y) * W / box.w];
  // fingers: where the game has a right button (GAME.hold), a tap counts when the finger is lifted and holding it is the right button
  let held = null; const halt = $("halt");
  const drop = () => { if (held) clearTimeout(held.timer); held = null; }, key = (code) => { word(code); X.key(1, 0); word(code); X.key(0, 0); };
  function press(id, x, y) { drop(); held = { id, x, y, timer: setTimeout(() => { held = null; X.mouse(5, x, y, 0); if (navigator.vibrate) navigator.vibrate(25); }, 420) }; }
  function lift(id) { if (!held || held.id !== id) return; const { x, y } = held; drop(); X.finger(1, id, x, y); X.finger(2, id, x, y); }
  function touched() { if (halt.className) return; halt.className = "on"; }
  halt.addEventListener("click", () => { if (running) key("Escape"); });
  addEventListener("keydown", (e) => {
    if (!running) { if (canStart && !e.repeat && !/^(Tab|F\d+|Shift|Control|Alt|Meta)/.test(e.key)) { e.preventDefault(); begin(); } return; } if (e.ctrlKey && !e.code.startsWith("Control") || e.altKey || e.metaKey) return;
    stage.style.cursor = "none"; word(e.code); if (X.key(1, e.repeat ? 1 : 0)) e.preventDefault(); if (e.key.length === 1) { word(e.key); X.typed(); }
  });
  addEventListener("keyup", (e) => { if (!running) return; word(e.code); X.key(0, 0); });
  addEventListener("pointerdown", (e) => { if (!running) return; Sound.wake(); const [x, y] = at(e); if (e.pointerType === "touch") { touched(); if (e.target === halt) return; if (GAME.hold) press(e.pointerId, x, y); else X.finger(1, e.pointerId, x, y); } else { if (e.button === 1) e.preventDefault(); X.mouse(1, x, y, e.button); } });
  addEventListener("mousedown", (e) => { if (e.button === 1) e.preventDefault(); });
  addEventListener("pointermove", (e) => { if (!running) return; if (arrow) stage.style.cursor = ""; const [x, y] = at(e); if (e.pointerType === "touch") { if (GAME.hold) { if (held && held.id === e.pointerId && Math.hypot(x - held.x, y - held.y) > 40) drop(); } else X.finger(0, e.pointerId, x, y); } else X.mouse(0, x, y, 0); });
  addEventListener("pointerup", (e) => { if (!running) return; const [x, y] = at(e); if (e.pointerType === "touch") { if (GAME.hold) lift(e.pointerId); else X.finger(2, e.pointerId, x, y); } else X.mouse(2, x, y, e.button); });
  addEventListener("pointercancel", (e) => { if (running && e.pointerType === "touch") { drop(); X.finger(2, e.pointerId, 0, 0); } });
  addEventListener("wheel", (e) => { if (running && e.deltaY) X.mouse(3, 0, e.deltaY < 0 ? 1 : -1, 0); }, { passive: true });
  document.addEventListener("mouseleave", () => { if (running) X.mouse(4, 0, 0, 0); });
  addEventListener("contextmenu", (e) => e.preventDefault());
  addEventListener("blur", () => { if (running) X.blur(); });
  document.addEventListener("visibilitychange", () => { if (!running) return; if (document.hidden) X.blur(); else asked = false; Sound.sleep(document.hidden); });
  addEventListener("resize", () => { if (pics.length) resize(); });
  const padList = () => { try { return navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected).slice(0, 2) : []; } catch (e) { return []; } };
  function pads() { const l = padList(), p = X.pads(l.length) >> 2; views(); l.forEach((d, k) => { for (let i = 0; i < 17; i++) F32[p + k * 19 + i] = d.buttons[i] ? d.buttons[i].value || +d.buttons[i].pressed : 0; F32[p + k * 19 + 17] = d.axes[0] || 0; F32[p + k * 19 + 18] = d.axes[1] || 0; }); }

  /* ---------- the loop ---------- */
  let last = 0, times = [], broken = false, layers = false, playing = false;
  function loop(t) {
    if (broken || manual) return; requestAnimationFrame(loop); const dt = Math.min(0.25, (t - last) / 1000); last = t; if (dt <= 0) return;
    try { pads(); const r = X.frame(dt, text.width, text.height, scene.width, scene.height); if (r & 1) { const l = !!(r & 2); if (l !== layers) { layers = l; scene.style.display = l ? "block" : "none"; times = []; } } awake(!!(r & 4)); if (!!(r & 8) !== playing) { playing = !playing; halt.hidden = !playing; } }
    catch (e) { broken = true; console.error(e); boot.style.display = ""; $("name").style.display = "none"; hint.textContent = "Something went wrong. Please reload the page."; return; }
    // when most pictures come late, the scene gets coarser, then the texts too
    times.push(dt); if (times.length >= 100) { const m = times.slice().sort((a, b) => a - b)[50]; times = []; if (m > 0.026 && !document.hidden) { if (layers && sceneCap > 1 && scene.width > W) sceneCap = Math.max(1, Math.min(sceneCap, scene.width / W) - 0.5); else if (!layers && mainCap > 1.5 && text.width > 1.5 * W) mainCap = Math.max(1.5, Math.min(mainCap, text.width / W) - 0.5); else return; resize(); } }
  }
  let canStart = false, manual = false;
  function begin() {
    if (running || !canStart) return; Sound.start(); running = true; const touch = matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches; X.start(touch ? 1 : 0); boot.style.display = "none"; stage.style.visibility = "visible"; last = performance.now(); requestAnimationFrame(loop);
  }
  boot.addEventListener("click", begin);

  /* ---------- loading ---------- */
  async function load() {
    resizeFirst(); const [prog, data, sound, tune, notes] = await Promise.all([get("game.wasm"), get("data/game.bin"), get("data/sound.bin"), get("music.wasm"), GAME.notes ? get("data/music.json") : null, ...FONT.map((f) => document.fonts.load((f === "Sans" ? "600" : "400") + " 20px " + f, "Aä")), document.fonts.load("500 20px Sans", "A"), document.fonts.load("700 20px Sans", "A"), document.fonts.load("400 20px Symbols", "★")]);
    for (const [n, b] of unpack(data)) files.set(n, b); const heard = unpack(sound); if (notes) { const t = JSON.parse(dec.decode(notes)); for (const n in t) heard.set(n, enc.encode(t[n])); } Sound.give(heard, tune);
    await Promise.all([...files].map(([n, b]) => new Promise((ok, no) => { const el = new Image(); el.onload = () => { const s = big.get(n) || [el.naturalWidth, el.naturalHeight]; images.set(n, pics.length); pics.push({ el, g: null, w: s[0], h: s[1], k: el.naturalWidth / s[0], soft: false }); ok(); }; el.onerror = () => no(new Error("picture " + n)); el.src = URL.createObjectURL(new Blob([b], { type: "image/webp" })); }))); files.clear();
    const wasi = { proc_exit() { throw new Error("the game stopped"); }, environ_sizes_get(a, b) { views(); U32[a >> 2] = 0; U32[b >> 2] = 0; return 0; }, environ_get: () => 0, random_get(p, n) { views(); crypto.getRandomValues(U8.subarray(p, p + n)); return 0; },
      clock_time_get(id, _, p) { new DataView(X.memory.buffer).setBigUint64(p, BigInt(Math.round((id === 0 ? Date.now() - new Date().getTimezoneOffset() * 60000 : performance.now()) * 1e6)), true); return 0; },   // the date is the one on the wall here
      fd_write(fd, v, n, out) { views(); let s = "", k = 0; for (let i = 0; i < n; i++) { const a = U32[(v >> 2) + 2 * i], l = U32[(v >> 2) + 2 * i + 1]; s += dec.decode(U8.slice(a, a + l)); k += l; } U32[out >> 2] = k; if (s.trim()) console.warn(s.trim()); return 0; } };
    const mod = await WebAssembly.compile(prog), imp = { js, wasi_snapshot_preview1: wasi }; for (const i of WebAssembly.Module.imports(mod)) if (i.module === "wasi_snapshot_preview1" && !wasi[i.name]) wasi[i.name] = () => 8;
    X = (await WebAssembly.instantiate(mod, imp)).exports; X._initialize(); measure = document.createElement("canvas").getContext("2d");
    canStart = true; bar.style.transform = "scaleX(1)"; boot.classList.add("ready"); hint.textContent = matchMedia("(pointer: coarse)").matches ? "Tap to start" : "Click or press a key to start"; (function wait() { if (running) return; if (padList().some((p) => p.buttons.some((b) => b.pressed))) begin(); else requestAnimationFrame(wait); })();
  }
  function resizeFirst() { pics[0] = { el: text, g: null, w: 1, h: 1, soft: false }; pics[1] = { el: scene, g: null, w: 1, h: 1, soft: false }; resize(); }
  load().catch((e) => { console.error(e); hint.textContent = location.protocol === "file:" ? "This game must be opened from a web server." : "Loading failed. Please reload the page."; });

  window.PLATFORM = { begin, step(n) { manual = true; const t = performance.now(); for (let i = 0; i < n; i++) { const r = X.frame(1 / 60, text.width, text.height, scene.width, scene.height); layers = !!(r & 2); scene.style.display = layers ? "block" : "none"; } return (performance.now() - t) / n; }, probe: () => cstr(X.probe()), go: (s, level, seed, bot) => { word(s); X.go(level || 0, seed || 0, bot ? 1 : 0); }, put: (s) => { word(s); X.put(); }, sound: Sound.state, info: () => ({ main: text.width, scene: layers ? scene.width : 0, mainCap, sceneCap, pics: pics.filter(Boolean).length, memory: X.memory.buffer.byteLength }) };   // for tests
})();
