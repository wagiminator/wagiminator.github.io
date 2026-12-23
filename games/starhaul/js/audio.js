/* STARHAUL: the music player (recorded pieces, streamed from music/), the engine hum and the sound effects (Web Audio). */
"use strict";

(function (XA) {
  const Store = XA.Store, U = XA.U;
  const A = (XA.Audio = {
    ctx: null, musicVol: Store.get("musicVol", 0.7), sfxVol: Store.get("sfxVol", 0.8), muted: false,
    lastSfx: {},
  });

  const SFX_GAIN = 1.9;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- Music ----------
     Every mood has its own pieces. They are played in random order, and none comes again before all others of its mood
     were heard; the order is remembered, so a new session goes on where the last one stopped. The files are streamed by
     <audio> elements: the browser decodes them outside of the game loop, so a busy moment of the game cannot interrupt
     the music. gain levels out the loudness of the recordings; fade = seconds to blend in, rest = pause between two pieces. */
  const TRACKS = {
    title: { fade: 1.2, rest: [3, 5], list: [["title", 0.62]] },
    docked: { fade: 2, rest: [4, 8], list: [["station-quartet", 0.62], ["station-trio", 0.68]] },
    calm: { fade: 3, rest: [5, 12], resume: true, list: [["flight-adagio", 0.6], ["flight-nocturne", 1], ["flight-pastoral", 0.98], ["flight-elegance", 0.78], ["flight-stardust", 0.63], ["flight-serenade", 0.65], ["flight-air", 0.67], ["flight-northern-dawn", 0.61]] },
    tension: { fade: 1.2, rest: [0, 0], list: [["contact-1", 0.72], ["contact-2", 0.95]] },
    combat: { fade: 0.5, rest: [0, 0], list: [["battle-1", 0.76], ["battle-2", 0.65], ["battle-3", 0.83], ["battle-4", 0.68]] },
    alien: { fade: 0.6, rest: [0, 0], list: [["alien", 0.74]] },
    waltz: { fade: 1.5, rest: [1, 2], list: [["waltz-1", 0.95], ["waltz-2", 0.8], ["waltz-3", 0.55]] },
    gameover: { fade: 0.8, rest: [6, 8], then: "calm", list: [["game-over", 0.76]] },
  };
  const MUSIC_GAIN = 0.85, MUSIC_DIR = "music/";
  const P = { mood: null, cur: null, out: [], idle: [], ahead: null, wait: 0, keep: null, fails: 0, timer: 0, last: 0, unlocked: false, order: Store.get("musicOrder", {}) };

  function nextTrack(mood) {
    const T = TRACKS[mood];
    let q = (P.order[mood] || []).filter((n) => T.list.some((e) => e[0] === n));
    if (!q.length) {
      q = T.list.map((e) => e[0]);
      for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
      if (q.length > 1 && q[0] === P.order[mood + ".last"]) q.push(q.shift());
    }
    const name = q.shift();
    P.order[mood] = q; P.order[mood + ".last"] = name; Store.set("musicOrder", P.order);
    return name;
  }
  function open(mood, name, at) {
    const el = P.idle.pop() || new window.Audio();
    const d = { el, mood, name, gain: TRACKS[mood].list.find((e) => e[0] === name)[1] * MUSIC_GAIN, k: 0, at: at || 0, pos: -1, stuck: 0, failed: false, blocked: false };
    el.onerror = () => { d.failed = true; };
    el.preload = "auto"; el.volume = 0; el.src = MUSIC_DIR + name + ".mp3";
    if (d.at > 0) el.currentTime = d.at;
    return d;
  }
  function close(d) {
    const el = d.el;
    el.onerror = null; el.pause(); el.removeAttribute("src"); el.load();     // gives the buffered data back
    if (P.idle.length < 3) P.idle.push(el);
  }
  function play(d) {
    const r = d.el.play();
    if (r && r.catch) r.catch((e) => { if (e.name === "NotAllowedError") d.blocked = true; else if (e.name !== "AbortError") d.failed = true; });
  }
  function start(mood, name, at) {
    if (P.ahead && P.ahead.mood === mood && !name) { P.cur = P.ahead; P.ahead = null; } else P.cur = open(mood, name || nextTrack(mood), at);
    P.wait = 0;
    play(P.cur);
  }
  // blends over to the music of another mood; the same mood just goes on
  A.playSong = function (mood) {
    if (P.mood === mood || !TRACKS[mood]) return;
    const old = P.cur;
    P.mood = mood; P.cur = null; P.wait = 0;
    if (old) {
      // a quiet piece that a fight interrupts is continued afterwards
      if (TRACKS[old.mood].resume && old.el.duration - old.el.currentTime > 25) P.keep = { mood: old.mood, name: old.name, at: Math.max(0, old.el.currentTime - 1) };
      old.fade = Math.min(1.5, TRACKS[mood].fade); P.out.push(old);
    }
    if (P.unlocked) begin();
    wake();
  };
  function begin() {
    const k = P.keep;
    if (k && k.mood === P.mood) { P.keep = null; start(k.mood, k.name, k.at); } else start(P.mood);
  }
  A.stopMusic = function () { if (P.cur) { P.cur.fade = 0.8; P.out.push(P.cur); } P.cur = null; P.mood = null; wake(); };
  // the next battle piece is loaded in advance, so that it starts without delay
  A.prepareSong = function (mood) { if (!P.ahead && P.unlocked && P.mood !== mood && TRACKS[mood]) P.ahead = open(mood, nextTrack(mood)); };
  A.nowPlaying = () => (P.cur ? { mood: P.mood, name: P.cur.name, at: P.cur.el.currentTime, volume: P.cur.el.volume, paused: P.cur.el.paused } : { mood: P.mood, name: null });

  // looks after the music: quickly while something is faded, otherwise twice a second
  function wake() { clearTimeout(P.timer); P.timer = setTimeout(care, 0); }
  function care() {
    const now = performance.now(), dt = Math.min(1, (now - P.last) / 1000);
    P.last = now;
    if (document.hidden) { P.timer = 0; for (const d of [P.cur, ...P.out]) if (d) d.el.pause(); return; }
    const vol = A.muted ? 0 : A.musicVol;
    P.out = P.out.filter((d) => {
      d.k -= dt / d.fade;
      if (d.k <= 0) { close(d); return false; }
      d.el.volume = U.clamp(d.k * d.gain * vol, 0, 1);
      return true;
    });
    const T = TRACKS[P.mood], c = P.cur;
    let busy = P.out.length > 0;
    if (P.unlocked && T) {
      if (!c) { P.wait -= dt; if (P.wait <= 0) begin(); } else {
        const el = c.el;
        if (c.k < 1) { c.k = Math.min(1, c.k + dt / (el.currentTime > 0.05 ? T.fade : 1e9)); busy = true; }
        el.volume = U.clamp(c.k * c.gain * vol, 0, 1);
        if (el.currentTime !== c.pos) { c.pos = el.currentTime; c.stuck = 0; if (c.k >= 1) P.fails = 0; } else c.stuck += dt;
        if (el.ended) {
          close(c); P.cur = null; P.wait = U.rand(T.rest[0], T.rest[1]);
          if (T.then) P.mood = T.then;
          if (P.wait <= 0) { begin(); busy = true; }
        } else if (c.failed || c.stuck > 12) {
          // a piece that cannot be loaded is left out; without any connection the player tries again now and then
          close(c); P.cur = null; P.wait = Math.min(30, 0.5 * Math.pow(2, P.fails++));
        } else if (el.paused && !c.blocked) play(c);                         // the system has stopped it
        else if (c.stuck > 4 && !c.nudged) { c.nudged = true; el.pause(); play(c); }
      }
    }
    P.timer = setTimeout(care, busy ? 40 : 500);
  }
  document.addEventListener("visibilitychange", () => { P.last = performance.now(); wake(); });
  for (const n of ["pointerdown", "keydown"]) window.addEventListener(n, () => { if (P.cur && P.cur.blocked) { P.cur.blocked = false; play(P.cur); } }, true);

  /* ---------- Audio graph ---------- */
  A.init = function () {
    P.unlocked = true; wake();                                               // browsers allow sound after the first key or click
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC());
    A.comp = ctx.createDynamicsCompressor();
    A.comp.threshold.value = -10; A.comp.ratio.value = 6; A.comp.attack.value = 0.004; A.comp.release.value = 0.2;
    A.comp.connect(ctx.destination);
    A.master = ctx.createGain(); A.master.gain.value = 1; A.master.connect(A.comp);
    A.sfxBus = ctx.createGain(); A.sfxBus.gain.value = A.sfxVol * SFX_GAIN; A.sfxBus.connect(A.master);
    // Reverb (generated impulse response) for explosions
    const len = Math.floor(ctx.sampleRate * 1.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    A.revSfx = ctx.createGain(); A.revSfx.gain.value = 0.45; A.revSfx.connect(A.sfxBus);
    A.reverbS = ctx.createConvolver(); A.reverbS.buffer = ir; A.reverbS.connect(A.revSfx);
    // Noise buffer
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.noiseBuf = nb;
  };

  A.setMusicVol = (v) => { A.musicVol = v; Store.set("musicVol", v); wake(); };
  A.setSfxVol = (v) => { A.sfxVol = v; Store.set("sfxVol", v); if (A.sfxBus) A.sfxBus.gain.value = v * SFX_GAIN; };
  A.toggleMute = () => {
    A.muted = !A.muted;
    if (A.master) A.master.gain.setTargetAtTime(A.muted ? 0 : 1, A.ctx.currentTime, 0.02);
    wake();
    return A.muted;
  };

  /* ---------- Sound effects ---------- */
  function noiseSrc(t, dur) {
    const s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf;
    s.start(t, Math.random() * 1.5); s.stop(t + dur);
    return s;
  }
  function osc(t, type, f0, f1, dur, vol, dest, curve) {
    const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) {
      if (curve === "lin") o.frequency.linearRampToValueAtTime(f1, t + dur);
      else o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    }
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || A.sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
    return g;
  }
  function noise(t, dur, type, f0, f1, q, vol, rev) {
    const ctx = A.ctx, n = noiseSrc(t, dur + 0.05), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    n.connect(f); f.connect(g); g.connect(A.sfxBus);
    if (rev) { const r = ctx.createGain(); r.gain.value = rev; g.connect(r); r.connect(A.reverbS); }
    return g;
  }
  const notes = (t, list, type, step, vol, dur) => list.forEach((m, i) => osc(t + i * step, type, mtof(m), mtof(m), dur || step * 1.6, vol));

  const SFX = {
    pulse: (t) => { osc(t, "square", 1400, 300, 0.12, 0.14); noise(t, 0.06, "highpass", 3000, 2000, 1, 0.08); },
    beam: (t) => { osc(t, "sawtooth", 900, 700, 0.09, 0.08); osc(t, "square", 1800, 1700, 0.09, 0.04); },
    military: (t) => { osc(t, "sawtooth", 2200, 500, 0.1, 0.11); osc(t, "square", 600, 200, 0.1, 0.08); },
    mining: (t) => { osc(t, "square", 300, 120, 0.2, 0.14); noise(t, 0.15, "bandpass", 500, 900, 2, 0.12); },
    enemyLaser: (t) => { osc(t, "square", 900, 200, 0.14, 0.08); },
    hitShield: (t) => { osc(t, "sine", 500, 1200, 0.15, 0.12); noise(t, 0.1, "bandpass", 2000, 4000, 3, 0.08); },
    hitHull: (t) => { noise(t, 0.3, "lowpass", 2000, 150, 1, 0.4, 0.2); osc(t, "sine", 120, 40, 0.25, 0.4); },
    hitEnemy: (t) => { noise(t, 0.12, "bandpass", 1500, 600, 2, 0.2); },
    explodeS: (t) => { noise(t, 1.0, "lowpass", 3000, 80, 1, 0.6, 0.5); osc(t, "sine", 90, 25, 0.8, 0.5); },
    explodeL: (t) => { noise(t, 2.6, "lowpass", 2500, 40, 1, 0.9, 0.9); osc(t, "sine", 70, 18, 2.2, 0.8); noise(t + 0.15, 1.6, "bandpass", 600, 100, 1, 0.4, 0.6); },
    missile: (t) => { noise(t, 0.8, "bandpass", 600, 2400, 1.5, 0.25, 0.3); osc(t, "sawtooth", 100, 500, 0.6, 0.05); },
    lock: (t) => { osc(t, "square", 1760, 1760, 0.06, 0.06); osc(t + 0.09, "square", 1760, 1760, 0.06, 0.06); },
    ecm: (t) => { for (let i = 0; i < 8; i++) osc(t + i * 0.06, "sawtooth", 200 + i * 300, 3000, 0.08, 0.05); noise(t, 0.6, "highpass", 2000, 6000, 1, 0.1); },
    bomb: (t) => { osc(t, "sine", 60, 1500, 0.4, 0.2, null, "lin"); noise(t + 0.3, 2.5, "lowpass", 5000, 60, 1, 0.9, 0.9); },
    alarm: (t) => { osc(t, "square", 880, 660, 0.18, 0.06); osc(t + 0.2, "square", 880, 660, 0.18, 0.06); },
    beep: (t) => osc(t, "sine", 1200, 1200, 0.07, 0.07),
    dock: (t) => { noise(t, 0.4, "lowpass", 800, 100, 1, 0.5, 0.4); osc(t, "square", 120, 80, 0.3, 0.15); osc(t + 0.25, "sine", 880, 880, 0.3, 0.06); },
    launch: (t) => { noise(t, 1.6, "bandpass", 200, 1600, 1, 0.3, 0.5); osc(t, "sawtooth", 60, 300, 1.4, 0.08, null, "lin"); },
    hyperCharge: (t) => { osc(t, "sawtooth", 80, 1600, 2.5, 0.06, null, "lin"); osc(t, "sine", 40, 800, 2.5, 0.1, null, "lin"); },
    hyper: (t) => { noise(t, 2.5, "bandpass", 100, 4000, 0.7, 0.5, 0.9); osc(t, "sawtooth", 2000, 50, 2.0, 0.1); },
    jumpOn: (t) => { osc(t, "sawtooth", 200, 900, 0.5, 0.06); noise(t, 0.5, "highpass", 1000, 4000, 1, 0.1); },
    jumpOff: (t) => { osc(t, "sawtooth", 900, 150, 0.5, 0.06); },
    scoop: (t) => { osc(t, "sine", 400, 1600, 0.25, 0.12); osc(t + 0.12, "sine", 800, 2400, 0.2, 0.08); },
    fuel: (t) => osc(t, "sine", 300, 500, 0.15, 0.04),
    buy: (t) => { osc(t, "square", 1320, 1320, 0.05, 0.05); osc(t + 0.05, "square", 1760, 1760, 0.09, 0.05); },
    sell: (t) => { osc(t, "square", 1760, 1760, 0.05, 0.05); osc(t + 0.05, "square", 2349, 2349, 0.09, 0.05); osc(t + 0.12, "sine", 3520, 3520, 0.12, 0.04); },
    deny: (t) => { osc(t, "square", 200, 150, 0.2, 0.08); },
    pod: (t) => { noise(t, 0.6, "bandpass", 400, 2000, 1, 0.3); osc(t, "square", 400, 1200, 0.5, 0.05); },
    message: (t) => { osc(t, "sine", 1046, 1046, 0.08, 0.06); osc(t + 0.09, "sine", 1568, 1568, 0.12, 0.06); },
    menuMove: (t) => osc(t, "square", 700, 700, 0.03, 0.035),
    menuOk: (t) => { osc(t, "square", 880, 880, 0.05, 0.05); osc(t + 0.05, "square", 1320, 1320, 0.08, 0.05); },
    menuBack: (t) => { osc(t, "square", 600, 600, 0.05, 0.05); osc(t + 0.05, "square", 400, 400, 0.08, 0.05); },
    rank: (t) => { let x = t + 0.3; for (const [m, d] of [[72, 0.15], [76, 0.15], [79, 0.15], [84, 0.45], [79, 0.15], [84, 0.9]]) { osc(x, "square", mtof(m), mtof(m), d * 1.4, 0.06); osc(x, "triangle", mtof(m - 12), mtof(m - 12), d * 1.4, 0.12); x += d; } },
    secret: (t) => notes(t, [72, 79, 84, 88, 91, 96, 100], "sine", 0.06, 0.07, 0.4),
    secretOff: (t) => notes(t, [84, 79, 72, 67], "sine", 0.07, 0.07, 0.3),
  };
  const GAP = { beam: 0.06, military: 0.06, hitEnemy: 0.05, fuel: 0.2, enemyLaser: 0.05 };

  A.sfx = function (name, vol) {
    if (!A.ctx || A.muted) return;
    if (A.ctx.state !== "running") { A.ctx.resume(); if (A.ctx.state === "closed") return; }
    const t = A.ctx.currentTime, last = A.lastSfx[name] || 0;
    if (t - last < (GAP[name] || 0.025)) return;
    A.lastSfx[name] = t;
    const f = SFX[name];
    if (f) f(t + 0.005);
  };

  /* ---------- Engine hum: a constant drone that follows the throttle ---------- */
  A.setEngine = function (level, jump) {
    if (!A.ctx || A.ctx.state !== "running") return;
    if (!A.eng) {
      const ctx = A.ctx;
      const n = ctx.createBufferSource(); n.buffer = A.noiseBuf; n.loop = true;
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 300; f.Q.value = 3;
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 40;
      const of = ctx.createBiquadFilter(); of.type = "lowpass"; of.frequency.value = 180;
      const g = ctx.createGain(); g.gain.value = 0;
      n.connect(f); f.connect(g); o.connect(of); of.connect(g); g.connect(A.sfxBus);
      n.start(); o.start();
      A.eng = { f, o, g };
    }
    const e = A.eng, t = A.ctx.currentTime, l = U.clamp(level, 0, 1);
    e.g.gain.setTargetAtTime(level < 0 ? 0 : 0.022 + l * 0.05 + (jump ? 0.04 : 0), t, 0.15);
    e.f.frequency.setTargetAtTime(200 + l * 700 + (jump ? 1800 : 0), t, 0.2);
    e.o.frequency.setTargetAtTime(35 + l * 30 + (jump ? 60 : 0), t, 0.2);
  };
})(window.XA);
