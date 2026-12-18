/* Synthesized music, sound effects and speech (Web Audio + Speech API). The songs and effects are added by each game. */

"use strict";

(function (XA) {
  const Store = XA.Store;
  const A = (XA.Audio = {
    ctx: null, musicVol: Store.get("musicVol", 0.7), sfxVol: Store.get("sfxVol", 0.8), muted: false,
    song: null, songName: null, step: 0, nextTime: 0, lastSfx: {},
  });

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
  const DR = (A.DR = {
    drive: { k: "x...x...x...x...", s: "....x.......x..x", h: ".xx..xx..xx..xxo" },
    funk: { k: "x..x..x...x..x..", s: "....x.......x...", h: "xxxxxxxxxxxxxxxx" },
    calm: { k: "x.........x.....", s: "....x.......x...", h: "x...x...x...x..." },
    taiko: { k: "x..x....x.x.x...", s: "......x.......x.", h: "................" },
    epic: { k: "x.x.x.x.x.x.x.x.", s: "....x..x....x.xx", h: "xxxxxxxxxxxxxxxx" },
    rock: { k: "x.......x.x.....", s: "....x.......x...", h: "x.x.x.x.x.x.x.xo" },
    bounce: { k: "x.......x.......", s: "....x.......x...", h: "x.x.x.x.x.x.x.x." },
    techno: { k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x." },
    breaks: { k: "x.....x...x.....", s: "....x.......x..x", h: "x.xxx.xxx.xxx.xx" },
    none: { k: "................", s: "................", h: "................" },
    waltz: { k: "x...........", s: "....x...x...", h: "............" },
  });
  const SONGS = (A.SONGS = {});


  function parsePart(p) {
    const part = { chords: p.chords.split(" ").map(parseChord), melody: null, melLen: 1 };
    if (p.mel) {
      part.melody = new Map();
      let pos = 0;
      for (const tok of p.mel.trim().split(/\s+/)) {
        const [n, d] = tok.split(":");
        const dur = +d || 1;
        if (n !== "r") part.melody.set(pos, { midi: noteToMidi(n), dur });
        pos += dur;
      }
      part.melLen = pos;
    }
    part.bars = part.chords.length;
    return part;
  }
  function prepare(def) {
    const s = Object.assign({}, def);
    s.bar = def.bar || 16;
    s.parts = { A: parsePart(def) };
    for (const k of ["B", "C"]) if (def[k]) s.parts[k] = parsePart(def[k]);
    // songs with more than one part run through a long form; the others simply loop
    s.form = (def.form || (def.B ? FORM : "A")).split(" ");
    s.leads = def.leads || [def.lead];
    const c0 = s.parts.A.chords[0];
    s.key = c0.pc; s.scale = c0.iv[1] === 3 ? SCALE.min : SCALE.maj;
    let lo = 127, hi = 0;
    for (const e of s.parts.A.melody ? s.parts.A.melody.values() : []) { lo = Math.min(lo, e.midi); hi = Math.max(hi, e.midi); }
    if (hi < lo) { lo = 76; hi = 91; }
    if (hi - lo < 14) { lo = Math.round((lo + hi) / 2) - 7; hi = lo + 14; }
    s.range = [lo, hi];
    s.drumsAlt = def.drums2 || busier(def.drums);
    s.bassAlt = def.bass2 || def.bass.split("").map((c, i) => (c === "." && i % 4 === 2 ? "O" : c)).join("");
    return s;
  }

  /* ---------- Arrangement: parts, breaks, solos and a key change, so a song takes minutes to come round ---------- */
  // i intro (no tune) · A B C parts as written · A2 B2 same tune with another sound and a second voice ·
  // h quiet break · s S new tunes made up over the chords of A or B (different on every pass) ·
  // d drum break · ^ a whole tone higher
  const FORM = "i A B A2 h C s B2 d S A^ A2^";
  const SCALE = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] };
  const NODRUMS = { k: "", s: "", h: "" };
  const HALF = { k: "x.......x.......", s: "........x.......", h: "x...x...x...x..." };
  function busier(d) {
    const k = d.k.split(""), sn = d.s.split(""), h = d.h.split("");
    if (k.length === 16 && k[10] === ".") k[10] = "x";
    if (sn.length === 16 && sn[15] === "." && sn[14] === ".") sn[15] = "x";
    for (let i = 0; i < h.length; i++) if (h[i] === "." && i % 2 === 0) h[i] = "x";
    if (h.length) h[h.length - 2] = "o";
    return Object.assign({}, d, { k: k.join(""), s: sn.join(""), h: h.join("") });
  }
  function makeSection(s, tok) {
    const tr = tok.endsWith("^") ? 2 : 0; tok = tok.replace("^", "");
    const P = s.parts, A0 = P.A, B0 = P.B || A0, C0 = P.C || B0;
    const lead = (i) => s.leads[i % s.leads.length];
    const half = (p) => Math.max(4, (p.bars / 2) | 0);
    const sec = { tok, part: A0, bars: A0.bars, lead: "mel", kind: lead(0), harm: false, oct: 0, vol: 1,
      drums: s.drums, bass: s.bass, arp: s.arp, pad: s.pad, tr };
    switch (tok) {
      case "i": sec.bars = half(A0); sec.lead = null; break;
      case "B": sec.part = B0; sec.bars = B0.bars; break;
      case "C": Object.assign(sec, { part: C0, bars: C0.bars, kind: lead(2), drums: s.bar === 16 ? HALF : s.drums, lead: C0.melody ? "mel" : "gen" }); break;
      case "A2": Object.assign(sec, { kind: lead(1), harm: true, drums: s.drumsAlt }); break;
      case "B2": Object.assign(sec, { part: B0, bars: B0.bars, kind: lead(1), harm: true, drums: s.drumsAlt }); break;
      case "h": Object.assign(sec, { bars: half(A0), drums: NODRUMS, bass: "R" + ".".repeat(s.bar - 1), oct: -12, vol: 0.75 }); break;
      case "s": Object.assign(sec, { lead: "gen", kind: lead(2), drums: s.drumsAlt, bass: s.bassAlt }); break;
      case "S": Object.assign(sec, { part: B0, bars: B0.bars, lead: "gen", kind: lead(1), drums: s.drumsAlt, bass: s.bassAlt }); break;
      case "d": Object.assign(sec, { bars: 4, lead: null, pad: false, arp: 0, drums: s.drumsAlt, bass: s.bassAlt }); break;
    }
    if (sec.lead === "gen") sec.mel = improvise(s, sec.part, sec.bars);
    sec.len = sec.bars * s.bar;
    return sec;
  }
  // pitch classes that fit a chord: its own tones, on weak steps also the scale tones that do not rub against them
  function fits(s, ch, strong) {
    const tones = ch.iv.map((i) => (ch.pc + i) % 12);
    if (strong) return tones;
    const out = tones.slice();
    for (const d of s.scale) {
      const pc = (s.key + d) % 12;
      if (!out.includes(pc) && !tones.some((t) => (pc - t + 12) % 12 === 1 || (t - pc + 12) % 12 === 1)) out.push(pc);
    }
    return out;
  }
  function nearest(pcs, target, lo, hi, avoid) {
    for (let d = 0; d < 24; d++) for (const m of [target + d, target - d]) {
      if (m >= lo && m <= hi && pcs.includes(((m % 12) + 12) % 12) && m !== avoid) return m;
    }
    return target;
  }
  // a new tune over the chords: four-bar phrases, the rhythm of the first bar comes back in the third, long notes at the end
  const RHY = [[4, 4, 4, 4], [2, 2, 4, 4, 4], [4, 2, 2, 8], [6, 2, 8], [2, 2, 2, 2, 4, 4], [3, 3, 2, 4, 4], [4, 4, 2, 2, 4], [6, 2, 4, 4], [2, 2, 4, 2, 2, 4], [4, 4, 8]];
  const ENDR = [[8, 8], [12, 4], [4, 4, 8], [16]];
  function improvise(s, part, bars) {
    const BL = s.bar, k = BL / 16, rnd = Math.random, mel = new Map(), [lo, hi] = s.range;
    let prev = Math.round((lo + hi) / 2), dir = rnd() < 0.5 ? 1 : -1, motif = null;
    for (let b = 0; b < bars; b++) {
      const ch = part.chords[b % part.chords.length], ph = b % 4, last = b === bars - 1;
      const rh = ph === 3 || last ? ENDR[(rnd() * ENDR.length) | 0] : ph === 2 && motif && rnd() < 0.7 ? motif : RHY[(rnd() * RHY.length) | 0];
      if (ph === 0) motif = rh;
      let pos = 0;
      rh.forEach((d, n) => {
        const strong = pos % 8 === 0 || (pos % 4 === 0 && d >= 4);
        if (rnd() < 0.22) dir = -dir;
        let target = prev + dir * (strong ? 1 + ((rnd() * 4) | 0) : 1 + ((rnd() * 2) | 0));
        if (target > hi - 1) { dir = -1; target = prev - 2; }
        if (target < lo + 1) { dir = 1; target = prev + 2; }
        let m = last && n === rh.length - 1 ? nearest([ch.pc], prev, lo, hi) : nearest(fits(s, ch, strong), target, lo, hi, rnd() < 0.7 ? prev : -1);
        if (n > 0 && !strong && rnd() < 0.08) m = null; // a breath
        if (m !== null) { mel.set(Math.round((b * 16 + pos) * k), { midi: m, dur: d * k }); prev = m; }
        pos += d;
      });
    }
    return mel;
  }

  /* ---------- Audio graph ---------- */
  A.init = function () {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC());
    A.comp = ctx.createDynamicsCompressor();
    A.comp.threshold.value = -12; A.comp.ratio.value = 4; A.comp.attack.value = 0.004; A.comp.release.value = 0.2;
    A.comp.connect(ctx.destination);
    A.master = ctx.createGain(); A.master.gain.value = 1; A.master.connect(A.comp);
    A.musicBus = ctx.createGain(); A.musicBus.gain.value = A.musicVol * 0.5; A.musicBus.connect(A.master);
    A.sfxBus = ctx.createGain(); A.sfxBus.gain.value = A.sfxVol; A.sfxBus.connect(A.master);
    // Reverb (generated impulse response) for a bit of room
    A.reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    A.reverb.buffer = ir;
    A.revMusic = ctx.createGain(); A.revMusic.gain.value = 0.2; A.revMusic.connect(A.musicBus);
    A.revSfx = ctx.createGain(); A.revSfx.gain.value = 0.45; A.revSfx.connect(A.sfxBus);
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
    setInterval(tick, 25);
    if (A.pendingList) { const l = A.pendingList; A.pendingList = null; A.list = null; A.playList(l[0], l[1]); }
    else if (A.pendingSong) { const s = A.pendingSong; A.pendingSong = null; A.songName = null; A.playSong(s); }
  };

  A.setMusicVol = (v) => { A.musicVol = v; Store.set("musicVol", v); if (A.musicBus) A.musicBus.gain.value = v * 0.5; };
  A.setSfxVol = (v) => { A.sfxVol = v; Store.set("sfxVol", v); if (A.sfxBus) A.sfxBus.gain.value = v; };
  A.toggleMute = () => {
    A.muted = !A.muted;
    if (A.master) A.master.gain.setTargetAtTime(A.muted ? 0 : 1, A.ctx.currentTime, 0.02);
    return A.muted;
  };

  /* ---------- Music voices ---------- */
  function env(g, t, a, peak, hold, rel, sustain = peak) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(sustain, t + a, hold * 0.3 + 0.01);
    g.gain.setTargetAtTime(0.0001, t + a + hold, rel);
  }
  function voiceLead(t, midi, dur, kind, vol = 1) {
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
    let lvl = kind === "soft" ? 0.11 : kind === "saw" ? 0.07 : 0.06;
    if (kind === "koto") {
      o1.type = "triangle"; o2.type = "sawtooth"; o2.detune.value = 3;
      flt.frequency.setValueAtTime(5000, t); flt.frequency.exponentialRampToValueAtTime(700, t + 0.3);
      lvl = 0.1 * vol;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(lvl, t + 0.003);
      g.gain.setTargetAtTime(0.0001, t + 0.01, Math.min(0.5, dur * 0.6));
    } else { lvl *= vol; env(g, t, 0.008, lvl, dur * 0.9, 0.07, lvl * 0.75); }
    o1.connect(flt); o2.connect(flt); flt.connect(g);
    g.connect(A.musicBus); g.connect(A.delay); g.connect(A.revIn);
    const end = t + dur + 0.6;
    for (const o of [o1, o2, lfo]) { o.start(t); o.stop(end); }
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
  function snare(t, dest, vol = 1) {
    const ctx = A.ctx, n = noiseSrc(t, 0.2), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "bandpass"; f.frequency.value = 1900; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.32 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    n.connect(f); f.connect(g); g.connect(dest); g.connect(A.revIn);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    og.gain.setValueAtTime(0.25 * vol, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(og); og.connect(dest); o.start(t); o.stop(t + 0.12);
  }
  function hat(t, dest, open) {
    const ctx = A.ctx, d = open ? 0.18 : 0.04, n = noiseSrc(t, d + 0.02), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "highpass"; f.frequency.value = 7500;
    g.gain.setValueAtTime(open ? 0.07 : 0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    n.connect(f); f.connect(g); g.connect(dest);
  }

  function scheduleStep(s, sec, ss, step, t, sd) {
    const BL = s.bar, st = ss % BL, bar = Math.floor(ss / BL), ch = sec.part.chords[bar % sec.part.chords.length], tr = sec.tr;
    const bus = A.musicBus, dr = sec.drums, fill = ss >= sec.len - 4 && dr.k && BL === 16;
    if (ss === 0 && dr.h) hat(t, bus, true); // a cymbal-ish opening for each section
    if (dr.k[st] === "x" || (fill && ss === sec.len - 4)) kick(t, bus);
    if (fill) snare(t, bus, 0.5 + 0.17 * (ss - sec.len + 4));
    else if (dr.s[st] === "x") snare(t, bus);
    if (dr.h[st] === "x") hat(t, bus, false);
    else if (dr.h[st] === "o") hat(t, bus, true);
    const b = sec.bass[st];
    if (b && b !== ".") {
      let root = 36 + ch.pc; if (root > 43) root -= 12;
      const m = b === "O" ? root + 12 : b === "5" ? root + 7 : b === "b" ? root + 6 : root;
      voiceBass(t, m + tr, sd * 1.5);
    }
    if (sec.arp) {
      const tones = ch.iv.concat([12]);
      const per = sec.arp === 2 ? 1 : 2; // notes per 16th
      for (let k = 0; k < per; k++) {
        const idx = (step * per + k) % tones.length;
        voiceArp(t + (k * sd) / per, 60 + ch.pc + tones[idx] + (ch.pc > 6 ? -12 : 0) + tr, sd / per);
      }
    }
    if (sec.pad && st === 0) voicePad(t, ch.iv.slice(0, 3).map((i) => 48 + ch.pc + i + tr), sd * BL);
    const ev = sec.lead === "gen" ? sec.mel.get(ss) : sec.lead === "mel" && sec.part.melody ? sec.part.melody.get(ss % sec.part.melLen) : null;
    if (ev && ev.midi != null) {
      const m = ev.midi + sec.oct + tr;
      voiceLead(t, m, ev.dur * sd, sec.kind, sec.vol);
      if (sec.harm) { // a second voice a third to a sixth below, on a tone of the chord
        const tones = ch.iv.map((i) => (ch.pc + i) % 12);
        for (let h = ev.midi - 3; h >= ev.midi - 9; h--) if (tones.includes(h % 12)) { voiceLead(t, h + sec.oct + tr, ev.dur * sd, sec.kind, 0.45 * sec.vol); break; }
      }
    }
  }

  function nextSection() {
    let s = A.song;
    A.secIdx++;
    if (A.secIdx >= s.form.length) {
      A.secIdx = 0; A.cycle++;
      // a playlist moves on to the next song after one pass through the form
      if (A.list) {
        const L = A.list;
        if (++L.i >= L.order.length) { L.i = 0; shuffle(L.order, L.order[L.order.length - 1]); }
        startSong(L.order[L.i], true); return;
      }
    }
    if (A.cycle > 0 && s.form[A.secIdx] === "i" && s.form.length > 1) A.secIdx++;
    A.sec = makeSection(s, s.form[A.secIdx]);
    A.secStep = 0;
    if (A.trace) A.trace(A.songName, A.sec);
  }
  function tick() {
    if (!A.ctx || !A.song) return;
    const ctx = A.ctx;
    if (A.nextTime < ctx.currentTime - 0.25) A.nextTime = ctx.currentTime + 0.05; // tab was in the background
    while (A.song && A.nextTime < ctx.currentTime + 0.15) {
      const s = A.song, sd = 60 / s.bpm / 4;
      scheduleStep(s, A.sec, A.secStep, A.step, A.nextTime, sd);
      A.nextTime += sd;
      A.step++;
      if (++A.secStep >= A.sec.len) nextSection();
    }
  }
  A._tick = tick; // for tests

  function startSong(name, keepTime) {
    const def = SONGS[name];
    A.songName = name;
    if (!def) { A.song = null; return; }
    if (!def._p) def._p = prepare(def);
    A.song = def._p;
    A.secIdx = -1; A.cycle = 0; A.step = 0;
    nextSection();
    if (!keepTime) A.nextTime = A.ctx.currentTime + 0.1;
    A.delay.delayTime.value = (60 / def.bpm) * 0.75;
  }
  A.playSong = function (name) {
    if (A.songName === name && !A.list) return;
    A.list = null; A.pendingList = null;
    if (!A.ctx) { A.songName = name; A.pendingSong = name; return; }
    startSong(name);
  };
  // shuffled; "notFirst" keeps the song that just played from coming straight back
  function shuffle(a, notFirst) {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    if (a.length > 1 && a[0] === notFirst) [a[0], a[1]] = [a[1], a[0]];
    return a;
  }
  // several songs one after another in a shuffled order; with "first" the first name always opens the list
  A.playList = function (names, first) {
    const key = names.join(",");
    if (A.list && A.list.key === key) return;
    const order = first ? [names[0]].concat(shuffle(names.slice(1))) : shuffle(names.slice());
    A.list = { key, order, i: 0 };
    if (!A.ctx) { A.pendingList = [names, first]; A.pendingSong = null; return; }
    startSong(order[0]);
  };
  A.stopMusic = function () { A.song = null; A.songName = null; A.pendingSong = null; A.list = null; A.pendingList = null; };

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

  const SFX = (A.SFX = {});
  A.fx = { osc, noise, notes, mtof, voiceLead };
  const GAP = (A.GAP = {});

  A.sfx = function (name, vol) {
    if (!A.ctx || A.muted || A.ctx.state !== "running") return;
    const t = A.ctx.currentTime, last = A.lastSfx[name] || 0;
    if (t - last < (GAP[name] || 0.025)) return;
    A.lastSfx[name] = t;
    const f = SFX[name];
    if (f) f(t + 0.005);
  };
  A.jingle = function (name) {
    if (!A.ctx) return;
    A.stopMusic();
    const t = A.ctx.currentTime + 0.05;
    const seq = {
      clear: [[72, 0.12], [76, 0.12], [79, 0.12], [84, 0.36], [83, 0.12], [84, 0.6]],
      gameover: [[69, 0.4], [65, 0.4], [62, 0.4], [57, 1.2]],
      rank: [[72, 0.15], [76, 0.15], [79, 0.15], [84, 0.45], [79, 0.15], [84, 0.9]],
    }[name];
    if (!seq) return;
    let x = t;
    for (const [m, d] of seq) { voiceLead(x, m, d * 0.95, "square"); voiceLead(x, m - 12, d * 0.95, "soft"); x += d; }
  };

  /* ---------- Speech: a little announcer through the Web Speech API ---------- */
  A.voiceOn = Store.get("voice", true);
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
  A.lastSay = 0;
  A.say = function (text, opt = {}) {
    if (!A.voiceOn || A.muted || !window.speechSynthesis) return;
    const now = performance.now();
    if (!opt.force && now - A.lastSay < (opt.gap || 900)) return;
    A.lastSay = now;
    try {
      if (opt.interrupt !== false) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice || pickVoice()) u.voice = voice;
      u.lang = "en-US"; u.rate = opt.rate || 1; u.pitch = opt.pitch ?? 1; u.volume = Math.min(1, A.sfxVol + 0.2);
      speechSynthesis.speak(u);
    } catch (e) { /* speech not available */ }
  };
})(window.XA);
