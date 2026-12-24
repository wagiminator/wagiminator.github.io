/* DREAMHOP: sound - recorded music in gapless loops, sound effects and voices */
"use strict";

(function (XA) {
  const Store = XA.Store;
  const A = (XA.Audio = { ctx: null, muted: Store.get("mute", false), musicVol: Store.get("musicVol", 0.7), sfxVol: Store.get("sfxVol", 0.8), ready: false });
  const bufs = {}, last = {};
  let noise = null;
  const VOICE = 1.5; // loudness of the story teller

  // name: [sample, pitch, volume, shortest pause between two of them]
  const MAP = {
    jackbox: ["clock", 1.5, 0.6], heart: ["life", 1.2, 0.8], clink: ["bump", 1.9, 0.7], hit: ["stomp", 1.5, 0.6, 0.05], load: ["bump", 0.8, 0.9], lift: ["spring", 0.7, 0.6], rumble: ["roll", 1, 1], crack: ["crumble", 1.3, 0.9], throw: ["whoosh", 1.5, 0.7], spit: ["pop", 1.3, 0.7],
    pop2: ["pop", 1.6, 0.7], splash2: ["splash", 1.25, 0.5], drip: ["gem", 0.55, 0.12], cartjump: ["jump", 0.8, 1], pound: ["whoosh", 1.25, 0.9], bonk: ["bump", 0.85, 0.8], sprout: ["vine", 1.5, 0.7], kick: ["bump", 1.4, 1], dark: ["glow", 0.55, 0.6],
    tick: ["move", 0.8, 0.5], bossin: ["laugh", 0.8, 1], back: ["move", 0.7, 1], jump: ["jump", 1, 0.55], land: ["land", 1, 0.4, 0.1], gem: ["gem", 1, 0.45, 0.04], thud: ["thud", 1, 0.8, 0.1], shoot: ["shoot", 1, 0.4, 0.06], crumble: ["crumble", 1, 0.6, 0.12], brick: ["brick", 1, 0.7, 0.05], pop: ["pop", 1, 0.7, 0.05],
    ouch: ["v_ouch", 1, 0.9], uhoh: ["v_uhoh", 1, 0.9], yippee: ["v_yippee", 1, 0.9], wheee: ["v_wheee", 1, 0.8], here: ["v_here", 1, 0.9], wow: ["v_wow", 1, 0.9], thunder: ["thunder", 1, 0.8, 0.2], move: ["move", 1, 0.7], squeal: ["squeal", 0.7, 0.8],
  };

  A.init = function () {
    if (A.ctx) { if (A.ctx.state !== "running") A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (A.ctx = new AC());
    A.master = c.createGain(); const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.18; A.master.connect(lim); lim.connect(c.destination);
    A.musicBus = c.createGain(); A.sfxBus = c.createGain(); A.back = c.createGain(); A.musicBus.connect(A.back); A.back.connect(A.master); A.sfxBus.connect(A.master); vols();
    // the story teller: quiet and loud words come closer together, then everything is lifted
    A.say = c.createDynamicsCompressor(); A.say.threshold.value = -26; A.say.knee.value = 12; A.say.ratio.value = 3.5; A.say.attack.value = 0.004; A.say.release.value = 0.16; const up = c.createGain(); up.gain.value = VOICE; A.say.connect(up); up.connect(A.sfxBus);
    const D = XA.SFXDATA; let n = 0; const all = Object.keys(D).length;
    for (const k in D) { const t = atob(D[k]), d = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) d[i] = t.charCodeAt(i); c.decodeAudioData(d.buffer, (b) => { bufs[k] = b; if (++n === all) A.ready = true; }, () => { n++; }); }
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), q = nb.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; noise = nb;
    if (A.want) { const w = A.want; A.want = null; A.playSong(w); }
  };
  function vols() { if (!A.ctx) return; const m = A.muted ? 0 : 1; A.musicBus.gain.value = m * A.musicVol * (A.duck ? 0.45 : 0.85); A.sfxBus.gain.value = m * A.sfxVol * 1.1; }
  const unmute = () => { if (A.muted) A.toggleMute(); };
  A.setMusicVol = (v) => { unmute(); A.musicVol = v; Store.set("musicVol", v); vols(); };
  A.setSfxVol = (v) => { unmute(); A.sfxVol = v; Store.set("sfxVol", v); vols(); };
  A.toggleMute = () => { A.muted = !A.muted; Store.set("mute", A.muted); vols(); };
  A.setDuck = (d) => { if (A.duck !== d) { A.duck = d; vols(); } };

  A.sfx = function (name, vol = 1, pan = 0) {
    if (!A.ctx) return null;
    const m = MAP[name] || [name, 1, 0.8], b = bufs[m[0]]; if (!b) return null;
    const t = A.ctx.currentTime; if (last[name] && t - last[name] < (m[3] || 0.03)) return null; last[name] = t;
    const s = A.ctx.createBufferSource(), g = A.ctx.createGain(); s.buffer = b; s.playbackRate.value = m[1] * (m[0][0] === "v" ? 1 : 0.97 + Math.random() * 0.06); g.gain.value = m[2] * vol; s.connect(g);
    if (pan && A.ctx.createStereoPanner) { const p = A.ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p); p.connect(A.sfxBus); } else g.connect(A.sfxBus);
    s.start(); return s;
  };
  // the story teller; the music steps back while she speaks
  let voice = null;
  const back = (v, t, k) => { const g = A.back.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, k); };
  A.speak = (name) => {
    A.hush(); const b = A.ctx && bufs[name]; if (!b) return; const s = A.ctx.createBufferSource(), g = A.ctx.createGain(), t = A.ctx.currentTime;
    s.buffer = b; s.connect(g); g.connect(A.say); s.start(); voice = { s, g, end: t + b.duration }; back(0.5, t, 0.12); A.back.gain.setTargetAtTime(1, voice.end, 0.35);
  };
  A.speaking = () => !!voice && A.ctx.currentTime < voice.end;
  A.hush = () => { if (!voice) return; const t = A.ctx.currentTime, v = voice; voice = null; if (t < v.end) { v.g.gain.setValueAtTime(1, t); v.g.gain.linearRampToValueAtTime(0, t + 0.25); v.s.stop(t + 0.3); back(1, t, 0.35); } };

  /* ---------- Music: whole tracks in memory, looped by the sound hardware without any gap ----------
     A file holds the start of the track, the loop and a little of the loop's beginning again, so the loop points
     (js/music.js) lie in equal surroundings. The tracks are base64 scripts: they load from file:// as well. */
  const M = (A.Mus = { cur: null, bufs: new Map(), wait: {} });
  M.load = function (name) {
    const b = M.bufs.get(name); if (b) { M.bufs.delete(name); M.bufs.set(name, b); return Promise.resolve(b); }
    if (M.wait[name]) return M.wait[name];
    return (M.wait[name] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "assets/music/" + name + ".js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }).then(() => {
      const t = atob(XA.MUSIC[name]), d = new Uint8Array(t.length); delete XA.MUSIC[name]; for (let i = 0; i < t.length; i++) d[i] = t.charCodeAt(i);
      return new Promise((ok, no) => A.ctx.decodeAudioData(d.buffer, ok, no));
    }).then((buf) => { M.bufs.set(name, buf); delete M.wait[name]; for (const k of M.bufs.keys()) { if (M.bufs.size <= 3) break; if (!M.cur || k !== M.cur.name) M.bufs.delete(k); } return buf; }, (e) => { delete M.wait[name]; throw e; }));
  };
  A.prepare = (name) => (A.ctx ? M.load(name).catch(() => {}) : Promise.resolve());
  A.playSong = function (name) {
    if (!A.ctx) { A.want = name; return; }
    if (M.cur && M.cur.name === name) return;
    A.stopMusic(0.35); const c = (M.cur = { name });
    M.load(name).then((buf) => {
      if (M.cur !== c) return; // something else is playing by now
      const s = A.ctx.createBufferSource(), g = A.ctx.createGain(), l = XA.LOOPS[name]; s.buffer = buf; if (l) { s.loop = true; s.loopStart = l[0]; s.loopEnd = l[1]; }
      s.connect(g); g.connect(A.musicBus); s.start(); c.src = s; c.g = g;
    }, () => { /* no music file: the game goes on without */ });
  };
  A.stopMusic = function (fade = 0.4) {
    A.want = null; const c = M.cur; M.cur = null; if (!c || !c.src) return;
    const t = A.ctx.currentTime; c.g.gain.setValueAtTime(1, t); c.g.gain.linearRampToValueAtTime(0, t + fade); c.src.stop(t + fade + 0.05);
  };
  // steady sounds of the surroundings: wind, water, cart
  let amb = null;
  A.ambient = function (kind, level) {
    if (!A.ctx || !noise) return;
    if (!amb) { const s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(); s.buffer = noise; s.loop = true; f.type = "bandpass"; f.Q.value = 0.8; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(A.sfxBus); s.start(); amb = { f, g }; }
    const t = A.ctx.currentTime, fr = kind === "wind" ? 500 + Math.sin(t * 1.3) * 200 : kind === "deep" ? 160 : 900; amb.f.frequency.setTargetAtTime(fr, t, 0.2); amb.g.gain.setTargetAtTime(kind ? level : 0, t, 0.25);
  };
})(window.XA);
