/* Ironfall: soundtrack (recorded tracks or a synthesized tracker version), sound effects and voice announcements.
   All tunes are original compositions in the style of late-80s Amiga action game soundtracks. */
"use strict";

(function (XA) {
  const Store = XA.Store;
  const A = (XA.Audio = {
    ctx: null, muted: false,
    song: null, songName: null, step: 0, nextTime: 0, lastSfx: {},
  });

  // volume levels 0-10, 8 is the normal loudness
  const MUSIC_STEP = 1 / 8, SFX_STEP = 0.5 / 8;
  A.musicLvl = Store.get("musicLvl", 8); A.musicVol = A.musicLvl * MUSIC_STEP;
  A.sfxLvl = Store.get("sfxLvl", 8); A.sfxVol = A.sfxLvl * SFX_STEP;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function noteToMidi(n) {
    const m = /^([a-g])(#|b)?(\d)$/.exec(n);
    if (!m) return null;
    return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  }
  const QUAL = { "": [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], "7": [0, 4, 7, 10], sus4: [0, 5, 7], dim: [0, 3, 6] };
  function parseChord(s) {
    const m = /^([A-G])(#|b)?(.*)$/.exec(s);
    const pc = (NOTE[m[1].toLowerCase()] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12) % 12;
    return { pc, iv: QUAL[m[3]] || QUAL[""] };
  }

  /* ---------- Songs ---------- */
  const DR = {
    rock: { k: "x.......x.x.....", s: "....x.......x...", h: "x.x.x.x.x.x.x.xo" },
    drive: { k: "x...x...x...x...", s: "....x.......x..x", h: ".xx..xx..xx..xxo" },
    calm: { k: "x.........x.....", s: "....x.......x...", h: "x...x...x...x..." },
    half: { k: "x.......x.......", s: "........x.......", h: "x.x.x.x.x.x.x.x." },
    boss: { k: "x.x.x.x.x.x.x.x.", s: "....x..x....x.xx", h: "xxxxxxxxxxxxxxxx" },
    // deep zone: four-to-the-floor techno, broken beats and industrial patterns with claps (c)
    techno: { k: "x...x...x...x...", s: "................", c: "....x.......x...", h: "..o...o...o...o." },
    broken: { k: "x.....x...x.....", s: "....x.......x..x", c: "........x.......", h: "x.xxx.xxx.xxx.xo" },
    indust: { k: "x..x..x.x..x..x.", s: "....x.......x...", c: "....x..x....x...", h: "xxoxxxoxxxoxxxox" },
    hard: { k: "x...x...x...x.x.", s: "....x.......x...", c: "....x...x...x..x", h: "o.xxo.xxo.xxo.xx" },
  };
  const SONGS = {
    title: {
      bpm: 128, drums: DR.rock, bass: "R.RO.RR.R.RO.R5.", arp: 1, pad: true, lead: "saw",
      chords: "Dm Dm Bb Bb C C Am Am Dm Dm Gm Gm Bb C A A",
      mel: "d5:4 a5:4 f5:2 e5:2 d5:4 a4:6 c5:2 d5:4 e5:4 " +
        "f5:4 d6:4 c6:2 bb5:2 a5:4 f5:8 g5:4 a5:4 " +
        "c6:6 bb5:2 a5:4 g5:4 e5:4 g5:4 c6:4 e6:4 " +
        "d6:6 c6:2 a5:4 e5:4 a5:12 r:4 " +
        "d6:4 a5:4 f5:2 g5:2 a5:4 d6:6 e6:2 f6:4 e6:4 " +
        "d6:4 bb5:4 g5:4 bb5:4 d6:6 c6:2 bb5:4 a5:4 " +
        "bb5:4 d6:4 f6:4 d6:4 e6:4 c6:4 g5:4 e6:4 " +
        "c#6:4 e6:4 a6:4 g6:4 e6:4 c#6:4 a5:8 ",
    },
    shop: {
      bpm: 100, drums: DR.calm, bass: "R...5...O...5.R.", arp: 2, pad: true, lead: "soft",
      chords: "Cmaj7 Am7 Fmaj7 G",
      mel: "e5:4 g5:4 b5:6 a5:2 c6:4 a5:4 e5:8 " +
        "f5:4 a5:4 c6:4 e6:4 d6:8 b5:8 ",
    },
    level1: {
      bpm: 140, drums: DR.drive, bass: "R.RR.RO.R.RR.R5O", arp: 1, pad: false, lead: "square",
      chords: "Em C D B Em C Am B",
      mel: "e5:2 e5:2 g5:2 b5:2 e6:4 d6:2 b5:2 c6:4 g5:4 e5:4 g5:4 " +
        "a5:2 a5:2 f#5:2 d5:2 a5:4 b5:2 a5:2 f#5:8 d#5:4 f#5:4 " +
        "g5:2 g5:2 b5:2 e6:2 g6:4 f#6:2 e6:2 e6:4 c6:4 g5:4 c6:4 " +
        "a5:4 c6:4 e6:4 a6:4 f#6:4 d#6:4 b5:8 ",
    },
    level2: {
      bpm: 112, drums: DR.half, bass: "R..R..O.R..R.5O.", arp: 2, pad: true, lead: "fm",
      chords: "Am Fmaj7 Dm7 E Am Fmaj7 G E",
      mel: "e6:4 a5:2 c6:2 e6:4 a6:4 g6:6 f6:2 e6:4 c6:4 " +
        "d6:4 f6:4 a6:4 f6:4 g#6:8 e6:4 b5:4 " +
        "c6:4 e6:4 a6:4 b6:4 c7:6 b6:2 a6:4 f6:4 " +
        "g6:4 d6:4 b5:4 d6:4 e6:8 g#5:4 b5:4 ",
    },
    level3: {
      bpm: 124, drums: DR.broken, acid: true, bass: "RRORR5RORRORR5RO", arp: 0, stab: "x..x..x...x..x..", lead: "pluck",
      chords: "C#m C#m A B C#m C#m F#m G#",
      mel: "c#5:2 r:2 c#5:2 e5:2 r:2 g#5:2 r:2 f#5:2 e5:4 d#5:2 c#5:2 r:8 " +
        "c#5:2 r:2 e5:2 a5:2 r:2 b5:2 a5:2 g#5:2 f#5:4 d#5:4 b4:8 " +
        "g#5:2 r:2 g#5:2 b5:2 r:2 c#6:2 b5:2 g#5:2 e5:4 g#5:4 c#6:8 " +
        "a5:4 f#5:4 c#6:4 a5:4 g#5:4 c6:4 d#6:8 ",
    },
    level4: {
      bpm: 146, drums: DR.indust, acid: true, bass: "RR.RO.RR5.RR.ORR", arp: 1, stab: "x.......x..x....", lead: "saw",
      chords: "Dm Dm Bb A Dm Dm Gm A",
      mel: "d6:3 d6:3 a5:2 d6:2 e6:2 f6:4 e6:2 d6:2 c6:2 a5:2 c6:4 d6:4 " +
        "f6:3 f6:3 d6:2 bb5:4 d6:4 e6:4 c#6:4 a5:8 " +
        "a6:3 a6:3 f6:2 d6:4 f6:4 g6:2 f6:2 e6:2 d6:2 e6:4 f6:4 " +
        "g6:4 d6:4 bb5:4 g6:4 e6:4 a6:4 c#6:8 ",
    },
    level5: {
      bpm: 150, drums: DR.hard, acid: true, bass: "R.RR.RO.R.RR.Rb.", arp: 1, stab: "x..x..x.x..x..x.", lead: "pluck",
      chords: "Bm G A F# Bm G Em F#",
      mel: "b5:2 b5:2 r:2 d6:2 r:2 f#6:2 e6:2 d6:2 d6:4 b5:4 g5:4 b5:4 " +
        "c#6:2 c#6:2 r:2 e6:2 r:2 a6:2 g6:2 f#6:2 f#6:8 a#5:4 c#6:4 " +
        "d6:2 d6:2 r:2 f#6:2 r:2 b6:2 a6:2 g6:2 g6:4 d6:4 b5:4 d6:4 " +
        "e6:4 g6:4 b6:4 g6:4 f#6:4 e6:4 c#6:4 a#5:4 ",
    },
    ridge: {
      bpm: 132, drums: DR.rock, bass: "R.RRO.R.R.RR5.O.", arp: 1, pad: true, lead: "saw",
      chords: "Am F C G Am F Dm E",
      mel: "a5:4 c6:2 e6:2 a6:6 g6:2 f6:4 c6:4 a5:4 c6:4 " +
        "g6:6 e6:2 c6:4 e6:4 d6:4 b5:2 d6:2 g6:8 " +
        "e6:4 a6:4 c7:4 b6:2 a6:2 a6:6 g6:2 f6:4 c6:4 " +
        "d6:4 f6:4 a6:4 f6:4 g#6:4 e6:4 b5:4 e6:4 ",
    },
    temple: {
      bpm: 118, drums: DR.broken, bass: "R...R.O.R..5R.O.", arp: 2, pad: true, stab: "......x.......x.", lead: "fm",
      chords: "Em F Em G Am F Em B",
      mel: "e5:3 f5:1 g5:2 b5:2 e6:4 b5:4 c6:4 a5:4 f5:4 a5:4 " +
        "b5:2 e6:2 g6:4 f6:2 e6:2 b5:4 d6:4 b5:4 g5:8 " +
        "e6:4 c6:2 a5:2 c6:4 e6:4 f6:4 e6:2 c6:2 a5:8 " +
        "g5:2 b5:2 e6:4 f6:2 e6:2 b5:4 d#6:4 f#6:4 b5:8 ",
    },
    dive: {
      bpm: 104, drums: DR.calm, bass: "R.....5.O.....5.", arp: 2, pad: true, lead: "soft",
      chords: "Dm7 Am7 Bb C Dm7 Fmaj7 Gm A",
      mel: "d5:4 f5:4 a5:4 c6:4 e6:6 c6:2 a5:8 " +
        "bb5:4 d6:4 f6:4 d6:4 e6:4 c6:4 g5:8 " +
        "a5:4 d6:4 f6:6 e6:2 c6:4 e6:4 a5:8 " +
        "bb5:4 d6:4 g6:4 d6:4 c#6:4 e6:4 a5:8 ",
    },
    brood: {
      bpm: 126, drums: DR.broken, acid: true, bass: "R.RbRR.OR.R5R.bO", arp: 0, pad: true, stab: "...x..x....x..x.", lead: "pluck",
      chords: "F#m F#m D E F#m A Bm C#",
      mel: "f#5:2 r:2 a5:2 c#6:2 r:4 b5:2 a5:2 f#5:2 r:2 c#6:2 f#6:2 e6:4 c#6:4 " +
        "d6:2 r:2 a5:2 f#5:2 r:4 a5:4 g#5:2 r:2 b5:2 e6:2 r:8 " +
        "f#6:2 r:2 c#6:2 a5:2 f#5:4 a5:4 c#6:2 r:2 e6:2 a6:2 g#6:4 e6:4 " +
        "f#6:4 d6:4 b5:4 d6:4 c#6:4 f6:4 g#6:8 ",
    },
    tower: {
      bpm: 140, drums: DR.indust, bass: "RRR.RRO.RRR.R5O.", arp: 1, stab: "x...x...x.x.x...", lead: "square",
      chords: "Dm C Bb C Dm F Gm A",
      mel: "d5:2 d5:2 a5:4 f5:2 g5:2 a5:4 g5:2 g5:2 e5:4 c5:4 e5:4 " +
        "f5:2 f5:2 bb5:4 d6:4 bb5:4 c6:2 bb5:2 g5:4 e5:4 g5:4 " +
        "a5:2 a5:2 d6:4 f6:2 e6:2 d6:4 c6:4 a5:2 c6:2 f6:8 " +
        "g6:2 f6:2 d6:4 bb5:4 d6:4 e6:2 e6:2 c#6:4 a5:8 ",
    },
    fly: {
      bpm: 156, drums: DR.drive, bass: "ROROROROROROR5R5", arp: 1, pad: true, lead: "saw",
      chords: "Em G D A Em C D B",
      mel: "e6:6 b5:2 g5:4 b5:4 d6:6 b5:2 g5:8 " +
        "f#6:6 d6:2 a5:4 d6:4 e6:4 c#6:4 a5:8 " +
        "g6:6 e6:2 b5:4 e6:4 g6:4 e6:4 c6:4 e6:4 " +
        "a6:4 f#6:4 d6:4 f#6:4 d#6:4 f#6:4 b6:8 ",
    },
    brain: {
      bpm: 148, drums: DR.hard, acid: true, bass: "RRORRRORRR5RRROb", arp: 1, stab: "x.....x.....x...", lead: "saw",
      chords: "Cm Ab Fm G Cm Eb Ab G",
      mel: "c6:3 g5:3 eb5:2 g5:4 c6:4 ab5:3 c6:3 eb6:2 c6:8 " +
        "f6:3 c6:3 ab5:2 c6:4 f6:4 d6:4 b5:4 g5:8 " +
        "c6:2 d6:2 eb6:4 g6:4 eb6:4 bb5:4 eb6:4 g6:8 " +
        "ab6:4 eb6:4 c6:4 eb6:4 d6:4 g6:4 b5:8 ",
    },
    boss: {
      bpm: 160, drums: DR.boss, bass: "RRORRORRRRORRORO", arp: 1, pad: false, lead: "saw",
      chords: "Em F Em F Em F G F#",
      mel: "e5:2 r:2 e5:2 f5:2 g5:4 b5:4 a5:2 r:2 c6:2 a5:2 f5:4 c5:4 " +
        "e5:2 g5:2 b5:2 e6:2 d6:4 b5:4 c6:8 a5:8 " +
        "e6:4 b5:2 g5:2 e5:4 g5:4 f5:4 a5:4 c6:4 f6:4 " +
        "g6:4 d6:2 b5:2 g5:4 d6:4 c#6:4 f#6:4 a#5:8 ",
    },
    final: {
      bpm: 166, drums: DR.indust, acid: true, bass: "RRORRbRORROR5RbO", arp: 1, stab: "x..x..x.........", lead: "saw",
      chords: "Gm Ab Gm Ab Gm Ab F# Ab",
      mel: "g5:2 r:2 g5:2 ab5:2 bb5:4 d6:4 c6:2 r:2 eb6:2 c6:2 ab5:4 eb5:4 " +
        "g5:2 bb5:2 d6:2 g6:2 f#6:4 d6:4 eb6:8 c6:8 " +
        "g6:4 d6:2 bb5:2 g5:4 bb5:4 ab5:4 c6:4 eb6:4 ab6:4 " +
        "f#6:4 c#6:2 a#5:2 f#5:4 a#5:4 c6:8 ab5:8 ",
    },
  };

  function prepare(def) {
    const s = Object.assign({}, def);
    s.chords = def.chords.split(" ").map(parseChord);
    s.melody = new Map();
    let pos = 0;
    for (const tok of def.mel.trim().split(/\s+/)) {
      const [n, d] = tok.split(":");
      const dur = +d || 1;
      if (n !== "r") s.melody.set(pos, { midi: noteToMidi(n), dur });
      pos += dur;
    }
    s.melLen = pos;
    s.len = s.chords.length * 16;
    return s;
  }

  /* ---------- Audio graph ---------- */
  A.init = function () {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC({ latencyHint: "interactive" }));
    A.comp = ctx.createDynamicsCompressor();
    A.comp.threshold.value = -12; A.comp.ratio.value = 4; A.comp.attack.value = 0.004; A.comp.release.value = 0.2;
    A.comp.connect(ctx.destination);
    A.master = ctx.createGain(); A.master.gain.value = 1; A.master.connect(A.comp);
    A.musicBus = ctx.createGain(); A.musicBus.gain.value = A.musicVol * 0.5; A.musicBus.connect(A.master);
    A.sfxBus = ctx.createGain(); A.sfxBus.gain.value = A.sfxVol; A.sfxBus.connect(A.master);
    A.synBus = ctx.createGain(); A.synBus.gain.value = 1.6; A.synBus.connect(A.sfxBus);
    // the recorded tracks are mastered already: past the compressor
    A.trackBus = ctx.createGain(); A.trackBus.gain.value = Mus.gain(); A.trackBus.connect(ctx.destination);
    // Reverb (generated impulse response)
    A.reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    A.reverb.buffer = ir;
    A.revMusic = ctx.createGain(); A.revMusic.gain.value = 0.28; A.revMusic.connect(A.musicBus);
    A.revSfx = ctx.createGain(); A.revSfx.gain.value = 0.3; A.revSfx.connect(A.sfxBus);
    A.revIn = ctx.createGain(); A.revIn.connect(A.reverb);
    A.reverb.connect(A.revMusic);
    A.reverbS = ctx.createConvolver(); A.reverbS.buffer = ir; A.reverbS.connect(A.revSfx);
    // Echo for the lead voice
    A.delay = ctx.createDelay(1.5); A.delay.delayTime.value = 0.35;
    A.delayFb = ctx.createGain(); A.delayFb.gain.value = 0.33;
    A.delayOut = ctx.createGain(); A.delayOut.gain.value = 0.3;
    A.delay.connect(A.delayFb); A.delayFb.connect(A.delay); A.delay.connect(A.delayOut); A.delayOut.connect(A.musicBus);
    // Noise buffer
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.noiseBuf = nb;
    decodeAll();
    setInterval(tick, 25);
    if (A.pendingSong) { const s = A.pendingSong; A.pendingSong = null; A.playSong(s); }
  };

  A.setMusicLvl = (n) => { A.musicLvl = n; A.musicVol = n * MUSIC_STEP; Store.set("musicLvl", n); if (A.musicBus) A.musicBus.gain.value = A.musicVol * 0.5; Mus.vol(); };
  A.setSfxLvl = (n) => { A.sfxLvl = n; A.sfxVol = n * SFX_STEP; Store.set("sfxLvl", n); if (A.sfxBus) A.sfxBus.gain.value = A.sfxVol; };
  A.toggleMute = () => {
    A.muted = !A.muted;
    if (A.master) A.master.gain.setTargetAtTime(A.muted ? 0 : 1, A.ctx.currentTime, 0.02);
    Mus.vol();
    return A.muted;
  };

  /* ---------- Music voices ---------- */
  function env(g, t, a, peak, hold, rel, sustain = peak) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(sustain, t + a, hold * 0.3 + 0.01);
    g.gain.setTargetAtTime(0.0001, t + a + hold, rel);
  }
  function voiceLead(t, midi, dur, kind) {
    const ctx = A.ctx, f = mtof(midi);
    const g = ctx.createGain();
    const flt = ctx.createBiquadFilter(); flt.type = "lowpass"; flt.Q.value = 2;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = kind === "saw" ? "sawtooth" : kind === "soft" ? "triangle" : "square";
    o2.type = kind === "soft" ? "sine" : "sawtooth";
    o1.frequency.value = f; o2.frequency.value = f; o2.detune.value = 9;
    // Vibrato that fades in, as on the classic tracker leads
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.35, dur));
    lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    flt.frequency.setValueAtTime(kind === "soft" ? 1800 : 1200, t);
    flt.frequency.linearRampToValueAtTime(kind === "soft" ? 2400 : 3800, t + 0.03);
    flt.frequency.setTargetAtTime(kind === "soft" ? 1600 : 2200, t + 0.05, 0.2);
    const lvl = kind === "soft" ? 0.11 : kind === "saw" ? 0.07 : 0.06;
    env(g, t, 0.008, lvl, dur * 0.9, 0.07, lvl * 0.75);
    o1.connect(flt); o2.connect(flt); flt.connect(g);
    g.connect(A.musicBus); g.connect(A.delay); g.connect(A.revIn);
    const end = t + dur + 0.6;
    for (const o of [o1, o2, lfo]) { o.start(t); o.stop(end); }
  }
  // 303-style acid bass: resonant filter sweep, accent on every first note of a beat
  function voiceAcid(t, midi, dur, cut, accent) {
    const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.value = mtof(midi);
    flt.type = "lowpass"; flt.Q.value = accent ? 16 : 11;
    flt.frequency.setValueAtTime(cut * (accent ? 2.4 : 1.6), t); flt.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur * 0.9);
    const v = accent ? 0.2 : 0.13;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.setTargetAtTime(0.0001, t + dur * 0.75, 0.03);
    const ws = A.drive || (A.drive = (() => { const w = ctx.createWaveShaper(), c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.4); } w.curve = c; w.connect(A.musicBus); return w; })());
    o.connect(flt); flt.connect(g); g.connect(ws);
    o.start(t); o.stop(t + dur + 0.2);
  }
  // short chord stab (detuned saws through a closing filter)
  function voiceStab(t, midis, dur) {
    const ctx = A.ctx, g = ctx.createGain(), flt = ctx.createBiquadFilter();
    flt.type = "lowpass"; flt.Q.value = 4; flt.frequency.setValueAtTime(4200, t); flt.frequency.exponentialRampToValueAtTime(500, t + dur);
    g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    flt.connect(g); g.connect(A.musicBus); g.connect(A.delay); g.connect(A.revIn);
    for (const m of midis) for (const d of [-12, 12]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = mtof(m); o.detune.value = d; o.connect(flt); o.start(t); o.stop(t + dur + 0.05); }
  }
  // plucked metallic lead and an FM bell
  function voicePluck(t, midi, dur) {
    const ctx = A.ctx, f = mtof(midi), g = ctx.createGain(), flt = ctx.createBiquadFilter();
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = "square"; o2.type = "sawtooth"; o1.frequency.value = f; o2.frequency.value = f * 2; o2.detune.value = 6;
    flt.type = "lowpass"; flt.Q.value = 6; flt.frequency.setValueAtTime(6000, t); flt.frequency.exponentialRampToValueAtTime(700, t + Math.min(0.35, dur));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.075, t + 0.004); g.gain.exponentialRampToValueAtTime(0.002, t + Math.max(0.12, dur * 0.95));
    o1.connect(flt); o2.connect(flt); flt.connect(g); g.connect(A.musicBus); g.connect(A.delay); g.connect(A.revIn);
    for (const o of [o1, o2]) { o.start(t); o.stop(t + dur + 0.1); }
  }
  function voiceFM(t, midi, dur) {
    const ctx = A.ctx, f = mtof(midi), car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    car.type = "sine"; car.frequency.value = f; mod.type = "sine"; mod.frequency.value = f * 3.5;
    mg.gain.setValueAtTime(f * 4, t); mg.gain.exponentialRampToValueAtTime(f * 0.3, t + dur);
    mod.connect(mg); mg.connect(car.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.005); g.gain.exponentialRampToValueAtTime(0.002, t + dur + 0.3);
    car.connect(g); g.connect(A.musicBus); g.connect(A.delay); g.connect(A.revIn);
    for (const o of [car, mod]) { o.start(t); o.stop(t + dur + 0.35); }
  }
  function voiceArp(t, midi, dur) {
    const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "square"; o.frequency.value = mtof(midi);
    g.gain.setValueAtTime(0.028, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.95);
    o.connect(g); g.connect(A.musicBus); g.connect(A.revIn);
    o.start(t); o.stop(t + dur);
  }
  function voiceBass(t, midi, dur) {
    const ctx = A.ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.value = mtof(midi);
    o2.type = "square"; o2.frequency.value = mtof(midi - 12);
    flt.type = "lowpass"; flt.Q.value = 7;
    flt.frequency.setValueAtTime(1500, t); flt.frequency.exponentialRampToValueAtTime(260, t + 0.16);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.005);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.7, 0.04);
    o.connect(flt); o2.connect(flt); flt.connect(g); g.connect(A.musicBus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.3); o2.stop(t + dur + 0.3);
  }
  function voicePad(t, midis, dur) {
    const ctx = A.ctx, g = ctx.createGain(), flt = ctx.createBiquadFilter();
    flt.type = "lowpass"; flt.frequency.value = 900; flt.Q.value = 0.7;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + dur * 0.3);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.85, 0.15);
    flt.connect(g); g.connect(A.musicBus); g.connect(A.revIn);
    for (const m of midis) for (const d of [-8, 8]) {
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = mtof(m); o.detune.value = d;
      o.connect(flt); o.start(t); o.stop(t + dur + 0.8);
    }
  }
  function noiseSrc(t, dur) {
    const s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf;
    s.start(t, Math.random() * 1.5); s.stop(t + dur);
    return s;
  }
  function kick(t, dest, vol = 0.9) {
    const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.32);
  }
  function snare(t, dest) {
    const ctx = A.ctx, n = noiseSrc(t, 0.2), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "bandpass"; f.frequency.value = 1900; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    n.connect(f); f.connect(g); g.connect(dest); g.connect(A.revIn);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    og.gain.setValueAtTime(0.25, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(og); og.connect(dest); o.start(t); o.stop(t + 0.12);
  }
  function clap(t, dest) {
    const ctx = A.ctx, f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "bandpass"; f.frequency.value = 1300; f.Q.value = 1.2;
    f.connect(g); g.connect(dest); g.connect(A.revIn);
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 3; i++) { g.gain.setValueAtTime(0.3, t + i * 0.011); g.gain.exponentialRampToValueAtTime(0.05, t + i * 0.011 + 0.009); }
    g.gain.setValueAtTime(0.28, t + 0.033); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    noiseSrc(t, 0.22).connect(f);
  }
  function hat(t, dest, open) {
    const ctx = A.ctx, d = open ? 0.18 : 0.04, n = noiseSrc(t, d + 0.02), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "highpass"; f.frequency.value = 7500;
    g.gain.setValueAtTime(open ? 0.07 : 0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    n.connect(f); f.connect(g); g.connect(dest);
  }

  function scheduleStep(s, step, t, sd) {
    const st = step % 16, bar = Math.floor(step / 16) % s.chords.length, ch = s.chords[bar];
    const bus = A.musicBus;
    if (s.drums.k[st] === "x") kick(t, bus, s.acid !== undefined ? 1.05 : 0.9);
    if (s.drums.s[st] === "x") snare(t, bus);
    if (s.drums.c && s.drums.c[st] === "x") clap(t, bus);
    if (s.drums.h[st] === "x") hat(t, bus, false);
    else if (s.drums.h[st] === "o") hat(t, bus, true);
    const b = s.bass[st];
    if (b !== ".") {
      let root = 36 + ch.pc; if (root > 43) root -= 12;
      const m = b === "O" ? root + 12 : b === "5" ? root + 7 : b === "b" ? root + 1 : root;
      if (s.acid) voiceAcid(t, m, sd * 1.1, 500 + 1500 * (0.5 + 0.5 * Math.sin(step / 24)), st % 4 === 0);
      else voiceBass(t, m, sd * 1.5);
    }
    if (s.arp) {
      const tones = ch.iv.concat([12]);
      const per = s.arp === 2 ? 1 : 2; // notes per 16th
      for (let k = 0; k < per; k++) {
        const idx = (step * per + k) % tones.length;
        voiceArp(t + (k * sd) / per, 60 + ch.pc + tones[idx] + (ch.pc > 6 ? -12 : 0), sd / per);
      }
    }
    if (s.stab && s.stab[st] === "x") voiceStab(t, ch.iv.slice(0, 3).map((i) => 60 + ch.pc + i - (ch.pc > 5 ? 12 : 0)), sd * 1.6);
    if (s.pad && st === 0) voicePad(t, ch.iv.slice(0, 3).map((i) => 48 + ch.pc + i), sd * 16);
    const ev = s.melody.get(step % s.melLen);
    if (ev && ev.midi != null) {
      if (s.lead === "pluck") voicePluck(t, ev.midi, ev.dur * sd);
      else if (s.lead === "fm") voiceFM(t, ev.midi, ev.dur * sd);
      else voiceLead(t, ev.midi, ev.dur * sd, s.lead);
    }
  }

  function tick() {
    if (!A.ctx || !A.song) return;
    const ctx = A.ctx, s = A.song, sd = 60 / s.bpm / 4;
    if (A.nextTime < ctx.currentTime - 0.25) A.nextTime = ctx.currentTime + 0.05; // tab was in the background
    while (A.nextTime < ctx.currentTime + 0.15) {
      scheduleStep(s, A.step, A.nextTime, sd);
      A.nextTime += sd;
      A.step++;
    }
  }

  const ALIAS = { ending: "shop" }; // synthesized stand-in for a track that only exists as a recording
  A.playSong = function (name) {
    if (A.songName === name) return;
    A.songName = name;
    if (!A.ctx) { A.pendingSong = name; return; }
    A.song = null;
    if (A.sampled) { Mus.play(name); return; }
    Mus.stop();
    const def = SONGS[ALIAS[name] || name];
    if (!def) return;
    if (!def._p) def._p = prepare(def);
    A.song = def._p;
    A.step = 0;
    A.nextTime = A.ctx.currentTime + 0.1;
    A.delay.delayTime.value = (60 / def.bpm) * 0.75;
  };
  A.stopMusic = function () { A.song = null; A.songName = null; A.pendingSong = null; Mus.stop(); };

  /* ---------- Sound effects ---------- */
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
    o.connect(g); g.connect(dest || A.synBus);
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
    n.connect(f); f.connect(g); g.connect(A.synBus);
    if (rev) { const r = ctx.createGain(); r.gain.value = rev; g.connect(r); r.connect(A.reverbS); }
    return g;
  }
  const notes = (t, list, type, step, vol, dur) => list.forEach((m, i) => osc(t + i * step, type, mtof(m), mtof(m), dur || step * 1.6, vol));

  const SFX = {
    spread: (t) => { osc(t, "square", 980, 380, 0.07, 0.03); noise(t, 0.04, "highpass", 3000, 1500, 1, 0.03); },
    laser: (t) => { osc(t, "sawtooth", 2400, 400, 0.14, 0.032); osc(t, "square", 1600, 1000, 0.08, 0.014); },
    bounce: (t) => { osc(t, "square", 600, 1200, 0.06, 0.03); },
    flame: (t) => noise(t, 0.12, "bandpass", 900, 300, 1.2, 0.07),
    homing: (t) => { noise(t, 0.25, "bandpass", 600, 2400, 3, 0.05); osc(t, "triangle", 300, 700, 0.12, 0.02); },
    beam: (t) => { osc(t, "sawtooth", 70 + Math.random() * 30, 60, 0.11, 0.05); noise(t, 0.11, "bandpass", 2600 + Math.random() * 1500, 1800, 6, 0.06); },
    hit: (t) => osc(t, "square", 300, 190, 0.03, 0.022),
    clang: (t) => { osc(t, "triangle", 2600, 2200, 0.06, 0.03); osc(t, "square", 1300, 1250, 0.04, 0.012); },
    eshot: (t) => osc(t, "triangle", 820, 420, 0.09, 0.04),
    eshot2: (t) => { osc(t, "square", 520, 200, 0.14, 0.035); },
    missile: (t) => noise(t, 0.35, "bandpass", 500, 2200, 2, 0.07),
    boom: (t) => { noise(t, 0.45, "lowpass", 3600, 160, 1, 0.4, 0.3); osc(t, "sine", 150, 38, 0.35, 0.5); },
    kill: (t) => { noise(t, 0.5, "lowpass", 3600, 160, 1, 0.68, 0.3); osc(t, "sine", 150, 38, 0.38, 0.8); }, // a destroyed enemy
    boomBig: (t) => {
      noise(t, 1.1, "lowpass", 2800, 80, 1.2, 0.62, 0.5);
      noise(t + 0.05, 0.6, "highpass", 3000, 800, 0.5, 0.12);
      osc(t, "sine", 110, 26, 0.9, 0.85);
      osc(t + 0.08, "sine", 80, 30, 0.6, 0.4);
    },
    boomHuge: (t) => {
      noise(t, 2.8, "lowpass", 3200, 50, 1.4, 0.85, 0.8);
      noise(t + 0.1, 1.4, "bandpass", 1600, 200, 0.6, 0.25, 0.5);
      osc(t, "sine", 95, 20, 2.2, 1.0);
      osc(t + 0.25, "sine", 70, 24, 1.6, 0.5);
      for (let i = 0; i < 8; i++) noise(t + 0.2 + i * 0.2, 0.4, "lowpass", 2600, 150, 1, 0.28);
    },
    playerHit: (t) => { osc(t, "sawtooth", 300, 70, 0.22, 0.13); noise(t, 0.14, "lowpass", 2500, 300, 1, 0.14); },
    playerDie: (t) => { SFX.boomBig(t); osc(t, "square", 900, 60, 1.2, 0.08, null, "lin"); },
    jump: (t) => osc(t, "square", 260, 620, 0.1, 0.035),
    land: (t) => noise(t, 0.08, "lowpass", 900, 200, 1, 0.07),
    gyro: (t) => { osc(t, "sawtooth", 200, 1400, 0.35, 0.05, null, "lin"); osc(t + 0.05, "square", 400, 1800, 0.3, 0.03, null, "lin"); },
    gyroOff: (t) => osc(t, "sawtooth", 1200, 200, 0.3, 0.04),
    mine: (t) => osc(t, "square", 1400, 1400, 0.04, 0.03),
    line: (t) => { noise(t, 1.4, "bandpass", 300, 3500, 3, 0.25, 0.5); osc(t, "sawtooth", 80, 900, 1.2, 0.08, null, "lin"); osc(t, "sine", 60, 30, 1.2, 0.5); },
    pickup: (t) => notes(t, [72, 76, 79, 84], "square", 0.045, 0.05),
    power: (t) => notes(t, [60, 64, 67, 72, 76, 79, 84], "square", 0.04, 0.05),
    diamond: (t) => { osc(t, "sine", 1760, 1760, 0.06, 0.05); osc(t + 0.045, "sine", 2637, 2637, 0.09, 0.045); },
    extra: (t) => notes(t, [67, 72, 76, 79, 84, 88], "square", 0.06, 0.06),
    shield: (t) => { osc(t, "sine", 400, 1600, 0.4, 0.08); osc(t, "triangle", 800, 3200, 0.4, 0.03); },
    energy: (t) => notes(t, [64, 68, 71, 76, 80], "triangle", 0.05, 0.08),
    checkpoint: (t) => notes(t, [76, 83, 88], "triangle", 0.08, 0.09, 0.25),
    block: (t) => { osc(t, "square", 180, 140, 0.05, 0.05); osc(t, "triangle", 900, 700, 0.04, 0.03); },
    blockOpen: (t) => { noise(t, 0.2, "lowpass", 2500, 300, 1, 0.15); notes(t + 0.05, [72, 79], "square", 0.05, 0.05); },
    crumble: (t) => noise(t, 0.3, "lowpass", 1800, 120, 1, 0.22),
    portal: (t) => { osc(t, "sine", 200, 1600, 1.4, 0.1, null, "lin"); osc(t, "triangle", 300, 2400, 1.4, 0.05, null, "lin"); noise(t, 1.4, "bandpass", 500, 5000, 4, 0.08); },
    splash: (t) => noise(t, 0.4, "bandpass", 1400, 300, 1, 0.16),
    sizzle: (t) => noise(t, 0.25, "highpass", 3000, 6000, 0.7, 0.07),
    crusher: (t) => { noise(t, 0.25, "lowpass", 900, 80, 1, 0.3); osc(t, "sine", 90, 35, 0.25, 0.4); },
    stomp: (t) => { noise(t, 0.5, "lowpass", 600, 60, 1, 0.45, 0.4); osc(t, "sine", 70, 25, 0.5, 0.9); },
    alarm: (t) => { for (let i = 0; i < 6; i++) osc(t + i * 0.36, "square", i % 2 ? 520 : 690, i % 2 ? 520 : 690, 0.3, 0.06); },
    charge: (t) => osc(t, "sawtooth", 100, 900, 0.9, 0.05, null, "lin"),
    roar: (t) => { noise(t, 1.0, "lowpass", 700, 150, 3, 0.3, 0.5); osc(t, "sawtooth", 70, 40, 1.0, 0.14); },
    zap: (t) => { noise(t, 0.3, "bandpass", 4000, 900, 5, 0.1); osc(t, "sawtooth", 1500, 100, 0.3, 0.04); },
    timeWarn: (t) => { osc(t, "square", 1200, 1200, 0.08, 0.05); osc(t + 0.12, "square", 1200, 1200, 0.08, 0.05); },
    tick: (t) => osc(t, "square", 2000, 2000, 0.02, 0.03),
    menuMove: (t) => osc(t, "square", 700, 700, 0.03, 0.035),
    menuOk: (t) => { osc(t, "square", 880, 880, 0.05, 0.05); osc(t + 0.05, "square", 1320, 1320, 0.08, 0.05); },
    menuBack: (t) => { osc(t, "square", 600, 600, 0.05, 0.05); osc(t + 0.05, "square", 400, 400, 0.08, 0.05); },
    deny: (t) => osc(t, "square", 130, 110, 0.18, 0.08),
    secret: (t) => notes(t, [72, 79, 84, 88, 91, 96, 100], "sine", 0.06, 0.07, 0.4),
    secretOff: (t) => notes(t, [84, 79, 72, 67], "sine", 0.07, 0.07, 0.3),
  };
  const GAP = { spread: 0.05, laser: 0.05, bounce: 0.06, flame: 0.06, homing: 0.12, beam: 0.075, hit: 0.04, clang: 0.06, eshot: 0.06, eshot2: 0.08, boom: 0.05, kill: 0.05, diamond: 0.035, block: 0.06, mine: 0.1, land: 0.12, sizzle: 0.2, tick: 0.2 };

  A.sfx = function (name) {
    if (!A.ctx || A.muted || A.ctx.state !== "running") return;
    const t = A.ctx.currentTime, last = A.lastSfx[name] || 0;
    if (t - last < (GAP[name] || 0.025)) return;
    A.lastSfx[name] = t;
    if (name === "beam" && A.buf.beam) { A.loop("beam", true); return; }
    if (playSample(name)) return;
    const f = SFX[name];
    if (f) f(t + 0.005);
  };

  // Short jingles (music is stopped while they play)
  A.jingle = function (name) {
    if (!A.ctx) return;
    A.stopMusic();
    if (A.sampled) { Mus.play(name === "gameover" ? "j_gameover" : "j_clear", true); return; }
    const t = A.ctx.currentTime + 0.05;
    const seq = {
      clear: [[72, 0.12], [76, 0.12], [79, 0.12], [84, 0.36], [83, 0.12], [84, 0.6]],
      gameover: [[69, 0.4], [65, 0.4], [62, 0.4], [57, 1.2]],
      victory: [[72, 0.15], [72, 0.15], [72, 0.15], [76, 0.45], [74, 0.15], [76, 0.15], [79, 0.9], [84, 1.2]],
      boss: [[64, 0.12], [67, 0.12], [71, 0.12], [76, 0.24], [74, 0.12], [76, 0.12], [79, 0.24], [83, 0.24], [88, 0.8]],
    }[name];
    if (!seq) return;
    let x = t;
    for (const [m, d] of seq) { voiceLead(x, m, d * 0.95, "square"); voiceLead(x, m - 12, d * 0.95, "soft"); x += d; }
  };

  /* ---------- Speech: recorded announcements, with the speech output of the browser as a fallback ---------- */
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
  A.lastSay = 0; A.said = [];
  A.say = function (text, opt = {}) {
    A.said.push(text); if (A.said.length > 20) A.said.shift();
    if (!A.voiceOn || A.muted) return;
    const now = performance.now();
    if (!opt.force && now - A.lastSay < (opt.gap || 700)) return;
    A.lastSay = now;
    if (A.voice(opt.key || VKEY[text]) || !window.speechSynthesis) return;
    try {
      if (opt.interrupt !== false) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice || pickVoice()) u.voice = voice;
      u.lang = "en-US"; u.rate = opt.rate || 1.0; u.pitch = opt.pitch ?? 0.75; u.volume = Math.min(1, A.sfxVol * 1.6 + 0.2);
      speechSynthesis.speak(u);
    } catch (e) { /* speech not available */ }
  };

  /* ---------- Sampled soundtrack: whole tracks in memory, looped by the sound hardware without any gap ----------
     A file holds the start of the track, the loop and a little of the loop's beginning again, so the loop points
     (js/music.js) lie in equal surroundings. The tracks are base64 scripts: they load from file:// as well. */
  const Mus = {
    cur: null, bufs: new Map(), wait: {},
    gain() { return A.muted ? 0 : A.musicVol * 0.9; },
    vol() { if (A.trackBus) A.trackBus.gain.value = Mus.gain(); },
    // loads and decodes a track once; the last three stay in memory
    load(name) {
      const b = Mus.bufs.get(name);
      if (b) { Mus.bufs.delete(name); Mus.bufs.set(name, b); return Promise.resolve(b); }
      if (Mus.wait[name]) return Mus.wait[name];
      return (Mus.wait[name] = new Promise((ok, no) => {
        const s = document.createElement("script");
        s.src = "assets/music/" + name + ".js"; s.onload = ok; s.onerror = no;
        document.head.appendChild(s);
      }).then(() => {
        const t = atob(XA.MUSIC[name]), d = new Uint8Array(t.length);
        delete XA.MUSIC[name];
        for (let i = 0; i < t.length; i++) d[i] = t.charCodeAt(i);
        return new Promise((ok, no) => A.ctx.decodeAudioData(d.buffer, ok, no));
      }).then((buf) => {
        Mus.bufs.set(name, buf); delete Mus.wait[name];
        for (const k of Mus.bufs.keys()) { if (Mus.bufs.size <= 3) break; if (!Mus.cur || k !== Mus.cur.name) Mus.bufs.delete(k); }
        return buf;
      }, (e) => { delete Mus.wait[name]; throw e; }));
    },
    play(name, once) {
      Mus.stop();
      const c = (Mus.cur = { name });
      Mus.load(name).then((buf) => {
        if (Mus.cur !== c) return; // something else is playing by now
        const s = A.ctx.createBufferSource(), g = A.ctx.createGain(), l = XA.LOOPS[name];
        s.buffer = buf;
        if (!once && l) { s.loop = true; s.loopStart = l[0]; s.loopEnd = l[1]; }
        s.connect(g); g.connect(A.trackBus); s.start();
        c.src = s; c.g = g;
      }, () => { /* no music file: the game goes on without */ });
    },
    stop() {
      const c = Mus.cur; Mus.cur = null;
      if (!c || !c.src) return;
      const t = A.ctx.currentTime;
      c.g.gain.setValueAtTime(1, t); c.g.gain.linearRampToValueAtTime(0, t + 0.4); c.src.stop(t + 0.45);
    },
  };
  // fetches a track that will be needed soon
  A.prepare = (name) => { if (A.sampled && A.ctx) Mus.load(name).catch(() => {}); };
  A.Mus = Mus;
  A.sampled = Store.get("sampled", true);
  A.setSampled = (on) => {
    A.sampled = on; Store.set("sampled", on);
    const s = A.songName; A.songName = null; A.stopMusic(); if (s) A.playSong(s);
  };
  /* ---------- Sampled sound effects and voices (base64 in js/sfx.js, decoded once) ---------- */
  A.buf = {};
  // effect: [sample, playback rate, gain]
  const SMAP = {
    spread: ["spread", 1, 0.3], laser: ["laser", 1, 0.32], bounce: ["bounce", 1, 0.3], flame: ["flame", 1, 0.26], homing: ["missile", 1.25, 0.28], line: ["line", 1, 0.95], gyro: ["gyro", 1, 0.55],
    hit: ["hit", 1, 0.25], clang: ["clang", 1, 0.2], eshot: ["eshot", 1, 0.3], eshot2: ["eshot2", 1, 0.32], missile: ["missile", 1, 0.4], mine: ["mine", 1, 0.45], zap: ["zap", 1, 0.32], charge: ["charge", 1, 0.55],
    boom: ["boom", 1.05, 0.5], kill: ["boom", 1.05, 0.95], boomBig: ["boomBig", 1, 1.15], boomHuge: ["boomHuge", 1, 1.12], crumble: ["crumble", 1, 0.45], splash: ["splash", 1, 0.5], gate: ["gate", 1, 0.8], switch: ["blockOpen", 1.2, 0.5], crack: ["crumble", 1.7, 0.2],
    stomp: ["stomp", 1, 0.9], crusher: ["crusher", 1, 0.55], portal: ["portal", 1, 0.8], roar: ["roar", 1, 0.9], alarm: ["alarm", 1, 0.55],
    playerHit: ["playerHit", 1, 0.7], playerDie: ["playerDie", 1, 0.9], power: ["power", 1, 0.55], pickup: ["pickup", 1, 0.45], energy: ["power", 1.2, 0.45], shield: ["power", 0.85, 0.5], extra: ["extra", 1, 0.6],
    bubble: ["bubble", 1, 0.5], shock: ["shock", 1, 0.5], torpedo: ["torpedo", 1, 0.55], growl: ["growl", 1, 0.55], line2: ["missile", 1.5, 0.4],
    diamond: ["diamond", 1, 0.26], blockOpen: ["blockOpen", 1, 0.5], checkpoint: ["checkpoint", 1, 0.6],
  };
  // MP3 puts silence (about 50 ms) in front of and behind every sample: finds the first and the last sound
  function edges(b) {
    const d = b.getChannelData(0), n = d.length; let pk = 0; for (let i = 0; i < n; i += 4) pk = Math.max(pk, Math.abs(d[i]));
    let a = 0, z = n - 1; while (a < n && Math.abs(d[a]) < pk * 0.012) a++; while (z > a && Math.abs(d[z]) < pk * 0.004) z--;
    b.from = Math.max(0, a / b.sampleRate - 0.001); b.to = (z + 1) / b.sampleRate;
  }
  function decodeAll() {
    const D = XA.SFXDATA;
    if (!D || !A.ctx) return;
    for (const k in D) {
      try {
        const bin = atob(D[k]), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const p = A.ctx.decodeAudioData(u.buffer, (b) => { edges(b); A.buf[k] = b; }, () => {});
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* skip this sample */ }
    }
  }
  function playBuf(key, rate, gain, loop) {
    const b = A.buf[key];
    if (!b) return null;
    const s = A.ctx.createBufferSource(), g = A.ctx.createGain();
    s.buffer = b; s.loop = !!loop; s.playbackRate.value = rate * (loop ? 1 : 1 + (Math.random() - 0.5) * 0.06);
    g.gain.value = gain;
    s.connect(g); g.connect(A.sfxBus);
    if (loop) { s.loopStart = b.from; s.loopEnd = b.to; }
    s.start(0, b.from || 0); s._g = g;
    return s;
  }
  function playSample(name) {
    const m = SMAP[name];
    if (!m || !A.buf[m[0]]) return false;
    playBuf(m[0], m[1], m[2]);
    return true;
  }
  // running sounds: they have to be asked for again and again and fade out by themselves otherwise
  const loops = {}, LOOP_GAIN = { jet: 0.3, beam: 0.5 };
  A.loop = function (name, on) {
    if (!A.ctx || A.ctx.state !== "running") return;
    const l = loops[name];
    if (on) { if (l) l.t = performance.now(); else { const s = playBuf(name, 1, LOOP_GAIN[name] || 0.4, true); if (s) loops[name] = { s, t: performance.now() }; } }
    else if (l) l.t = 0;
  };
  setInterval(() => { for (const n in loops) if (performance.now() - loops[n].t > 180) { const s = loops[n].s, t = A.ctx.currentTime; s._g.gain.setTargetAtTime(0, t, 0.05); s.stop(t + 0.3); delete loops[n]; } }, 60);
  const VOICE = 1.8; // voices stand out above the effects
  A.voice = (key) => {
    if (!key || !A.ctx || !A.voiceOn || A.muted || !A.buf[key]) return false;
    if (A.voiceSrc) try { A.voiceSrc.stop(); } catch (e) { /* done */ }
    if (window.speechSynthesis) speechSynthesis.cancel();
    A.voiceSrc = playBuf(key, 1, VOICE);
    return true;
  };
  const VKEY = {
    "Spread shot!": "v_spread", "Laser!": "v_laser", "Rebound!": "v_bounce", "Flamer!": "v_flame", "Homing missiles!": "v_homing", "Power up!": "v_power", "Maximum power!": "v_maxpower",
    "Power line!": "v_line", "Gyroscope!": "v_gyro", "Shield!": "v_shield", "Energy!": "v_energy", "Extra life!": "v_extra", "Big diamond!": "v_bonus", "Time bonus!": "v_time", "Checkpoint": "v_check", "Gate open!": "v_gate",
    "Core exposed!": "v_core", "Warning. Critical damage.": "v_crit", "Game over": "v_over", "Time out!": "v_timeout", "Stage clear!": "v_clear", "Mission complete. The machine is destroyed.": "v_mission", "Voice on": "v_voice",
  };
})(window.XA);
