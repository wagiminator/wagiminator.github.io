/* HELIX DIVER: sound. Music from the three-voice SID-style synthesizer (js/sid.js, tunes in js/tunes.js), rendered once
   into buffers in the background; sampled effects and voices (js/sfx.js) with small synthesized effects as fallback. */
"use strict";

(function (XA) {
  const Store = XA.Store;
  const A = (XA.Audio = {
    ctx: null, musicLvl: 8, sfxLvl: 8, musicVol: 1, sfxVol: 0.5, muted: false,
    songName: null, lastSfx: {}, buf: {},
  });

  /* Volume levels 0-10 as shown in the options; level 8 is the reference loudness. */
  const MUSIC_STEP = 1 / 8, SFX_STEP = 0.5 / 8;
  const level = (key) => Math.max(0, Math.min(10, Store.get(key, 8)));
  A.musicLvl = level("musicLvl"); A.musicVol = A.musicLvl * MUSIC_STEP;
  A.sfxLvl = level("sfxLvl"); A.sfxVol = A.sfxLvl * SFX_STEP;
  const MUSIC_K = 0.9; // the tunes are about as loud as the sampled tracks of the sister games

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- Audio graph ---------- */
  function initGraph() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    const ctx = (A.ctx = new AC());
    A.comp = ctx.createDynamicsCompressor();
    A.comp.threshold.value = -8; A.comp.ratio.value = 3.5; A.comp.attack.value = 0.004; A.comp.release.value = 0.2;
    A.comp.connect(ctx.destination);
    A.master = ctx.createGain(); A.master.gain.value = 1; A.master.connect(A.comp);
    A.sfxBus = ctx.createGain(); A.sfxBus.gain.value = A.sfxVol; A.sfxBus.connect(A.master);
    // the music runs past the compressor, so the effects do not pump it
    A.trackBus = ctx.createGain(); A.trackBus.gain.value = musicGain(); A.trackBus.connect(ctx.destination);
    // a short, damp room for the synthesized effects: inside a vessel, not a cathedral
    A.reverbS = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.5);
    }
    A.reverbS.buffer = ir;
    A.revSfx = ctx.createGain(); A.revSfx.gain.value = 0.35; A.revSfx.connect(A.sfxBus);
    A.reverbS.connect(A.revSfx);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.noiseBuf = nb;
    return true;
  }
  A.init = function () {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    if (!initGraph()) return;
    decodeAll();
    renderQueue();
    if (A.pendingSong) { const s = A.pendingSong; A.pendingSong = null; A.songName = null; A.playSong(s); }
  };

  function musicGain() { return A.muted ? 0 : A.musicVol * MUSIC_K; }
  A.setMusicLvl = (n) => { A.musicLvl = n; A.musicVol = n * MUSIC_STEP; Store.set("musicLvl", n); if (A.trackBus) A.trackBus.gain.value = musicGain(); };
  A.setSfxLvl = (n) => { A.sfxLvl = n; A.sfxVol = n * SFX_STEP; Store.set("sfxLvl", n); if (A.sfxBus) A.sfxBus.gain.value = A.sfxVol; };
  A.toggleMute = () => {
    A.muted = !A.muted;
    if (A.master) A.master.gain.setTargetAtTime(A.muted ? 0 : 1, A.ctx.currentTime, 0.02);
    if (A.trackBus) A.trackBus.gain.setTargetAtTime(musicGain(), A.ctx.currentTime, 0.02);
    return A.muted;
  };

  /* ---------- Music: every tune is rendered once, a slice at a time, so the game never stalls ---------- */
  const SR = 32000;
  const tunes = {};     // name -> AudioBuffer with loop points
  let job = null;       // { name, r }
  const queue = [];
  function want(name) {
    if (!XA.TUNES || !XA.TUNES[name] || tunes[name] || (job && job.name === name)) return;
    const i = queue.indexOf(name); if (i >= 0) queue.splice(i, 1);
    queue.unshift(name);
  }
  function renderQueue() {
    if (!XA.TUNES || !XA.SID) return;
    // the title first, then the rest in the order they are needed
    for (const n of ["title", "shop", "level1", "boss", "j_clear", "j_gameover", "level2", "boss2", "level3", "level4", "level5", "level6", "level7", "level8", "boss3", "ending", "j_victory"]) if (!queue.includes(n)) queue.push(n);
    setTimeout(renderSlice, 0);
  }
  function renderSlice() {
    const t0 = performance.now();
    while (performance.now() - t0 < 12) {
      if (!job) {
        while (queue.length && tunes[queue[0]]) queue.shift();
        if (!queue.length) return;
        const name = queue.shift();
        job = { name, r: new XA.SID.Renderer(XA.TUNES[name], SR) };
      }
      if (job.r.run(40)) {
        const res = job.r.finish(), b = A.ctx.createBuffer(1, res.data.length, SR);
        b.getChannelData(0).set(res.data);
        b._loop = [res.loopStart / SR, res.loopEnd / SR]; b._once = !!XA.TUNES[job.name].once;
        tunes[job.name] = b;
        const name = job.name; job = null;
        if (A.waiting === name) { A.waiting = null; start(name); }
      }
    }
    setTimeout(renderSlice, 4);
  }
  let cur = null; // { src, g, name }
  function fadeOut(c, sec) {
    if (!c) return;
    const t = A.ctx.currentTime;
    c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + sec);
    try { c.src.stop(t + sec + 0.02); } catch (e) { /* already stopped */ }
  }
  function start(name) {
    const b = tunes[name];
    fadeOut(cur, 0.35); cur = null;
    const ctx = A.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = b;
    if (!b._once) { src.loop = true; src.loopStart = b._loop[0]; src.loopEnd = b._loop[1]; }
    g.gain.value = 1; src.connect(g); g.connect(A.trackBus);
    src.start(ctx.currentTime + 0.03);
    cur = { src, g, name };
    return b.duration;
  }
  A.playSong = function (name) {
    if (A.songName === name) return;
    A.songName = name;
    if (!A.ctx) { A.pendingSong = name; return; }
    if (tunes[name]) { A.waiting = null; start(name); return; }
    fadeOut(cur, 0.35); cur = null;
    A.waiting = name; want(name);
  };
  A.stopMusic = function () { A.songName = null; A.pendingSong = null; A.waiting = null; if (A.ctx) fadeOut(cur, 0.4); cur = null; };
  // short jingles: the music stops while they play; returns their length in seconds
  const JLEN = { clear: 5, gameover: 5, victory: 8 };
  A.jingle = function (name) {
    if (!A.ctx) return 0;
    A.stopMusic();
    const key = "j_" + name;
    if (tunes[key]) { A.songName = key; return start(key) - 1.2; }
    A.waiting = key; want(key);
    return JLEN[name] || 4;
  };

  /* ---------- Synthesized effects (fallback and the small interface sounds) ---------- */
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
    const ctx = A.ctx, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = A.noiseBuf; n.start(t, Math.random() * 1.5); n.stop(t + dur + 0.05);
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
    pulse: (t) => osc(t, "square", 1100, 420, 0.07, 0.035),
    spread: (t) => osc(t, "sawtooth", 700, 260, 0.08, 0.03),
    laser: (t) => { osc(t, "sawtooth", 2200, 300, 0.16, 0.035); osc(t, "square", 1500, 900, 0.1, 0.015); },
    wave: (t) => osc(t, "sine", 420, 980, 0.1, 0.06),
    pod: (t) => osc(t, "triangle", 700, 420, 0.05, 0.02),
    missile: (t) => noise(t, 0.3, "bandpass", 700, 2600, 3, 0.07),
    torpedo: (t) => { noise(t, 0.25, "lowpass", 1200, 200, 1, 0.08); osc(t, "sine", 300, 120, 0.2, 0.05); },
    hit: (t) => osc(t, "triangle", 260, 160, 0.04, 0.04),
    ping: (t) => osc(t, "triangle", 900, 650, 0.06, 0.03),
    eshot: (t) => osc(t, "triangle", 760, 480, 0.08, 0.035),
    eshot2: (t) => osc(t, "square", 520, 260, 0.12, 0.03),
    // a wet squelch: a cell bursting open
    dart: (t) => { noise(t, 0.22, "bandpass", 1600, 300, 3, 0.07); osc(t, "sine", 240, 90, 0.18, 0.05); },
    boom: (t) => { noise(t, 0.45, "lowpass", 3500, 160, 1, 0.51, 0.4); osc(t, "sine", 140, 38, 0.35, 0.61); },
    boomBig: (t) => { noise(t, 1.1, "lowpass", 2600, 90, 1.2, 0.75, 0.7); osc(t, "sine", 110, 26, 0.9, 1.0); },
    boomHuge: (t) => { noise(t, 2.6, "lowpass", 3000, 60, 1.4, 0.8, 1.0); osc(t, "sine", 95, 20, 2.2, 1.0); },
    playerHit: (t) => { osc(t, "sawtooth", 260, 70, 0.25, 0.14); noise(t, 0.15, "lowpass", 2500, 300, 1, 0.15); },
    playerDie: (t) => { SFX.boomBig(t); osc(t, "square", 900, 60, 1.2, 0.08, null, "lin"); },
    shield: (t) => osc(t, "sine", 1800, 600, 0.16, 0.08),
    gem: (t) => { osc(t, "sine", 1568, 1568, 0.07, 0.05); osc(t + 0.05, "sine", 2093, 2093, 0.1, 0.05); },
    pickup: (t) => notes(t, [72, 76, 79, 84], "square", 0.05, 0.05),
    power: (t) => notes(t, [60, 64, 67, 72, 76, 79, 84], "square", 0.045, 0.05),
    nova: (t) => { noise(t, 1.6, "lowpass", 200, 6000, 2, 0.4, 0.8); osc(t, "sine", 60, 30, 1.4, 0.8); },
    formation: (t) => osc(t, "triangle", 500, 1000, 0.09, 0.07),
    menuMove: (t) => osc(t, "square", 700, 700, 0.03, 0.035),
    menuOk: (t) => { osc(t, "square", 880, 880, 0.05, 0.05); osc(t + 0.05, "square", 1320, 1320, 0.08, 0.05); },
    menuBack: (t) => { osc(t, "square", 600, 600, 0.05, 0.05); osc(t + 0.05, "square", 400, 400, 0.08, 0.05); },
    buy: (t) => notes(t, [84, 88, 91, 96], "sine", 0.05, 0.08),
    deny: (t) => osc(t, "square", 130, 110, 0.18, 0.08),
    alarm: (t) => { for (let i = 0; i < 6; i++) osc(t + i * 0.36, "square", i % 2 ? 520 : 690, i % 2 ? 520 : 690, 0.3, 0.06); },
    bounce: (t) => osc(t, "sine", 300, 600, 0.06, 0.03),
    erupt: (t) => noise(t, 1.2, "lowpass", 300, 1800, 2, 0.18),
    beam: (t) => { osc(t, "sawtooth", 90, 90, 1.2, 0.08); noise(t, 1.2, "bandpass", 900, 1400, 4, 0.08); },
    charge: (t) => osc(t, "sawtooth", 100, 800, 0.9, 0.05, null, "lin"),
    roar: (t) => { noise(t, 1.0, "lowpass", 600, 150, 3, 0.3, 0.6); osc(t, "sawtooth", 70, 45, 1.0, 0.12); },
    extra: (t) => notes(t, [67, 72, 76, 79, 84, 88], "square", 0.06, 0.06),
    secret: (t) => notes(t, [72, 79, 84, 88, 91, 96, 100], "sine", 0.06, 0.07, 0.4),
    secretOff: (t) => notes(t, [84, 79, 72, 67], "sine", 0.07, 0.07, 0.3),
    // a cell bursting: a wet squelch over the pop
    squish: (t, big) => {
      noise(t, big ? 0.36 : 0.24, "bandpass", big ? 1400 : 2200, big ? 180 : 320, 4, big ? 0.6 : 0.45);
      osc(t, "sine", big ? 210 : 340, big ? 50 : 80, big ? 0.26 : 0.16, big ? 0.6 : 0.45);
      noise(t + 0.03, 0.14, "highpass", 3000, 1200, 1, big ? 0.16 : 0.12);
    },
    // valves slamming shut: a heavy wet thud (heart) or a soft flap (vein)
    heartvalve: (t) => { osc(t, "sine", 120, 38, 0.3, 0.75); noise(t, 0.18, "lowpass", 900, 120, 1, 0.35, 0.3); },
    veinvalve: (t) => { osc(t, "sine", 200, 80, 0.14, 0.3); noise(t, 0.1, "bandpass", 1200, 400, 2, 0.12); },
    // the heart: a low double thump, felt more than heard
    heart: (t) => { osc(t, "sine", 70, 38, 0.16, 0.5); osc(t + 0.2, "sine", 62, 34, 0.14, 0.35); },
  };
  const GAP = { heartvalve: 0.15, veinvalve: 0.1, pop: 0.035, splat: 0.05, pulse: 0.05, spread: 0.06, pod: 0.08, hit: 0.04, ping: 0.06, eshot: 0.06, eshot2: 0.08, boom: 0.05, gem: 0.04, bounce: 0.1 };

  /* ---------- Sampled effects and voices (base64 in js/sfx.js, decoded once) ---------- */
  // effect: [sample, playback rate, gain]
  const SMAP = {
    pulse: ["shot", 1, 0.28], spread: ["shot", 0.85, 0.24], wave: ["zap", 0.85, 0.3], laser: ["laser", 1, 0.3], pod: ["shot", 1.3, 0.14],
    missile: ["missile", 1, 0.4], torpedo: ["mine", 0.85, 0.45], eshot: ["eshot", 1, 0.3], eshot2: ["eshot2", 1, 0.32],
    boom: ["boom", 1.1, 2.1], boomBig: ["boom", 0.82, 2.3], boomHuge: ["boomHuge", 1, 2.2], erupt: ["boom", 0.6, 1.2],
    hit: ["hit", 1, 0.25], playerHit: ["playerHit", 1, 0.7], playerDie: ["playerDie", 1, 0.8], roar: ["roar", 1, 0.85], alarm: ["alarm", 1, 0.55],
    nova: ["bomb", 1, 0.7], charge: ["charge", 1, 0.55], beam: ["beam", 1, 0.6],
    power: ["power", 1, 0.55], pickup: ["pickup", 1, 0.45], extra: ["extra", 1, 0.6], gem: ["credit", 1.1, 0.3],
    buy: ["buy", 1, 0.55], deny: ["deny", 1, 0.45], shield: ["zap", 1.5, 0.25],
    pop: ["boom", 1.6, 1.7], splat: ["boom", 1.25, 2.1], burst: ["boom", 0.95, 2.4],
  };
  // bursting cells: the pitched-up explosion sample with a wet squelch on top
  const LAYER = { pop: (t) => SFX.squish(t, false), splat: (t) => SFX.squish(t, true), burst: (t) => SFX.squish(t, true) };
  function decodeAll() {
    const D = XA.SFXDATA;
    if (!D || !A.ctx) return;
    for (const k in D) {
      try {
        const bin = atob(D[k]), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const p = A.ctx.decodeAudioData(u.buffer, (b) => { A.buf[k] = b; }, () => {});
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* skip this sample */ }
    }
  }
  function playBuf(key, rate, gain) {
    const b = A.buf[key];
    if (!b) return null;
    const ctx = A.ctx, s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.04);
    g.gain.value = gain;
    s.connect(g); g.connect(A.sfxBus);
    s.start();
    return s;
  }
  A.sfx = function (name) {
    if (!A.ctx || A.muted || A.ctx.state !== "running") return;
    const t = A.ctx.currentTime, last = A.lastSfx[name] || 0;
    if (t - last < (GAP[name] || 0.025)) return;
    A.lastSfx[name] = t;
    const m = SMAP[name];
    if (LAYER[name]) LAYER[name](t + 0.005);
    if (m && A.buf[m[0]]) { playBuf(m[0], m[1], m[2]); return; }
    const f = SFX[name];
    if (f) f(t + 0.005);
  };

  /* ---------- Speech: recorded lines, the browser's speech as fallback ---------- */
  A.voiceOn = Store.get("voice", true);
  A.setVoice = (on) => { A.voiceOn = on; Store.set("voice", on); if (!on && window.speechSynthesis) speechSynthesis.cancel(); };
  let voice = null;
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    const vs = speechSynthesis.getVoices();
    if (!vs.length) return null;
    const en = vs.filter((v) => /^en/i.test(v.lang));
    voice = en.find((v) => /Google US English|Samantha|Daniel|Alex|Aria|Guy|Zira|David/i.test(v.name)) || en[0] || vs[0];
    return voice;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  const VOICE = 1.8; // voices stand out above the effects
  function speak(key) {
    if (A.voiceSrc) try { A.voiceSrc.stop(); } catch (e) { /* done */ }
    A.voiceSrc = playBuf(key, 1, VOICE);
  }
  function voiceKey(t) {
    const s = t.toLowerCase();
    if (s.startsWith("warning! the pacemaker")) return "v_warn_pace";
    if (s.startsWith("warning! the bellows")) return "v_warn_bellows";
    if (s.startsWith("warning! the scar")) return "v_warn_weaver";
    if (s.startsWith("warning! the biofilm")) return "v_warn_bio";
    if (s.startsWith("warning! the tribunal")) return "v_warn_tri";
    if (s.startsWith("warning! the forge")) return "v_warn_forge";
    if (s.startsWith("warning! patch zero")) return "v_warn_patch";
    if (s.startsWith("mission accomplished")) return "v_mission";
    if (s.startsWith("warning")) return "v_bosswarn";
    if (s.startsWith("maximum")) return "v_maxpower";
    if (s.startsWith("power")) return "v_power";
    if (s.startsWith("stage clear. well")) return "v_clear0";
    if (s.startsWith("stage clear")) return "v_clear1";
    if (s.startsWith("nanobot")) return "v_nanobot";
    if (s.startsWith("smart")) return "v_bomb";
    if (s.startsWith("health")) return "v_health";
    if (s.startsWith("bonus")) return "v_bonus";
    if (s.startsWith("extra")) return "v_extra";
    if (s.startsWith("game over")) return "v_gameover";
    if (s.startsWith("voice on")) return "v_voice";
    return null;
  }
  A.lastSay = 0; A.said = [];
  A.say = function (text, opt = {}) {
    A.said.push(text); if (A.said.length > 20) A.said.shift();
    if (!A.voiceOn || A.muted) return;
    const now = performance.now();
    if (!opt.force && now - A.lastSay < (opt.gap || 700)) return;
    A.lastSay = now;
    const key = voiceKey(text);
    if (key && A.buf[key]) { speak(key); return; }
    if (!window.speechSynthesis) return;
    try {
      if (opt.interrupt !== false) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice || pickVoice()) u.voice = voice;
      u.lang = "en-US"; u.rate = opt.rate || 1.05; u.pitch = opt.pitch ?? 0.9; u.volume = Math.min(1, A.sfxVol + 0.2);
      speechSynthesis.speak(u);
    } catch (e) { /* speech not available */ }
  };
  // a recorded line by its key (the doctor in the supply capsule)
  A.voice = (key) => { if (A.ctx && A.voiceOn && !A.muted && A.buf[key]) speak(key); };
})(window.XA);
