/* BUBBLE PUFF: music in the style of the C64 sound chip. Three voices that keep running, like the
   real chip: pulse (with pulse-width modulation), triangle, sawtooth and noise waveforms, an ADSR
   envelope per voice, 50 Hz frame effects (arpeggio chords, delayed vibrato, drum wave tables)
   and a resonant low-pass filter on the bass voice. Kick and snare are played on the bass voice.
   The main theme is an original tune; the other songs of sound.js are played through the same voices. */
"use strict";

(function (XA) {
  const A = XA.Audio, DR = A.DR, FR = 1 / 50;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const QUAL = { "": [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], "7": [0, 4, 7, 10], sus4: [0, 5, 7], dim: [0, 3, 6] };
  function noteToMidi(n) {
    const m = /^([a-g])(#|b)?(\d)$/.exec(n);
    return m ? 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) : null;
  }
  function parseChord(s) {
    const m = /^([A-G])(#|b)?(.*)$/.exec(s);
    return { pc: (NOTE[m[1].toLowerCase()] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12) % 12, iv: QUAL[m[3]] || QUAL[""] };
  }

  /* ---------- the main theme (original) ----------
     A cheerful, bouncy tune: octave-jumping bass, off-beat arpeggio chords, a pulse lead. */
  const A1 = "g4:2 g4:1 r:1 c5:2 e5:2 d5:2 c5:2 g4:4  a4:2 a4:1 r:1 c5:2 e5:2 d5:4 c5:4  f4:2 a4:2 c5:2 f5:2 e5:2 d5:2 c5:2 a4:2  b4:2 d5:2 g5:4 f5:2 e5:2 d5:4 " +
             "g4:2 g4:1 r:1 c5:2 e5:2 g5:2 e5:2 c5:4  a5:2 g5:2 e5:2 c5:2 d5:2 e5:2 c5:4 ";
  const A_END1 = "d5:2 f5:2 a5:2 f5:2 g5:2 b5:2 d6:4  c6:4 g5:2 e5:2 c5:4 r:4 ";
  const A_END2 = "f5:2 e5:2 d5:2 c5:2 b4:2 d5:2 g5:4  c6:2 r:2 c6:2 b5:2 c6:4 r:4 ";
  const B = "a5:4 g5:2 f5:2 c5:4 a4:4  b4:2 d5:2 g5:2 b5:2 a5:4 g5:4  e5:2 g5:2 b5:4 a5:2 g5:2 e5:4  c6:2 b5:2 a5:2 e5:2 c5:4 e5:4 " +
            "f5:2 e5:2 f5:2 a5:2 c6:4 a5:4  g5:2 f5:2 g5:2 b5:2 d6:4 b5:4  e6:2 d6:2 c6:2 g5:2 e5:2 g5:2 c6:4  b5:2 a5:2 g5:2 f5:2 d5:2 b4:2 g4:4 ";
  const CA = "C Am F G C Am Dm,G C ", CB = "F G Em Am F G C G7 ";
  const THEME = {
    bpm: 156, chords: CA + CA + CB + CA, mel: A1 + A_END1 + A1 + A_END2 + B + A1 + A_END2,
    bass: "K.O.S.O.R.O.S.O.", arp: "..x-..x-..x-..x-",
  };
  const SID_SONGS = {
    theme: THEME,
    hurry: Object.assign({}, THEME, { bpm: 200 }),
  };
  // which tune plays where: the theme in every world (like the original), the rest through the chip voices
  const MAP = { title: "theme", candy: "theme", jungle: "theme", ice: "theme", volcano: "theme", castle: "theme" };

  /* ---------- preparing a song ---------- */
  function prep(def) {
    const s = { bpm: def.bpm, bar: def.bar || 16, lt: def.lt || 0 };
    s.chords = def.chords.trim().split(/\s+/).map((tok) => tok.split(",").map(parseChord));
    s.len = s.chords.length * s.bar;
    s.mel = new Map(); let pos = 0;
    for (const tok of def.mel.trim().split(/\s+/)) { const [n, d] = tok.split(":"), dur = +d || 1; if (n !== "r") s.mel.set(pos, { midi: noteToMidi(n) + s.lt, dur }); pos += dur; }
    s.melLen = pos;
    s.bass = def.bass; s.arp = def.arp;
    return s;
  }
  // an older song definition of sound.js, mapped onto the three chip voices
  function fromOld(def) {
    const BL = def.bar || 16, d = def.drums || DR.none;
    let bass = "";
    for (let i = 0; i < BL; i++) {
      const b = (def.bass || "")[i] || ".";
      bass += d.k[i] === "x" ? "K" : d.s[i] === "x" ? "S" : "RO5b".includes(b) ? b : ".";
    }
    const arp = def.arp ? "x.x.x.x.x.x.x.x.".slice(0, BL) : def.pad ? ("x" + ".".repeat(BL - 2) + "-") : "..x-..x-..x-..x-".slice(0, BL);
    return prep({ bpm: def.bpm, bar: BL, chords: def.chords, mel: def.mel, bass, arp, lt: -12 });
  }

  /* ---------- the chip ---------- */
  function Chip(ctx, dest) {
    const out = ctx.createGain(); out.gain.value = 0.42;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 28;   // removes the DC of the pulse waves
    out.connect(hp); hp.connect(dest);
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.Q.value = 5; filt.frequency.value = 2000; filt.connect(out);
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const voice = (to) => {
      const env = ctx.createGain(); env.gain.value = 0; env.connect(to);
      const saw = ctx.createOscillator(); saw.type = "sawtooth";
      const dl = ctx.createDelay(0.1), inv = ctx.createGain(); inv.gain.value = -1;
      const pg = ctx.createGain(); pg.gain.value = 0; saw.connect(pg); saw.connect(dl); dl.connect(inv); inv.connect(pg); pg.connect(env);   // pulse = saw - delayed saw
      const sg = ctx.createGain(); sg.gain.value = 0; saw.connect(sg); sg.connect(env);
      const tri = ctx.createOscillator(); tri.type = "triangle"; const tg = ctx.createGain(); tg.gain.value = 0; tri.connect(tg); tg.connect(env);
      const nz = ctx.createBufferSource(); nz.buffer = nb; nz.loop = true; const ng = ctx.createGain(); ng.gain.value = 0; nz.connect(ng); ng.connect(env);
      saw.start(); tri.start(); nz.start();
      return { env, saw, dl, tri, nz, w: { pulse: pg, saw: sg, tri: tg, noise: ng }, offAt: 0 };
    };
    this.ctx = ctx; this.out = out; this.filt = filt;
    this.v = [voice(out), voice(filt), voice(out)];   // 0 lead, 1 bass + drums (filtered), 2 arpeggio chords
  }
  const WAVE = { pulse: 0.36, saw: 0.3, tri: 0.62, noise: 0.34 };
  Chip.prototype.frame = function (v, t, midi, wave, pw, noiseRate) {
    const f = mtof(midi);
    v.saw.frequency.setValueAtTime(f, t); v.tri.frequency.setValueAtTime(f, t);
    v.dl.delayTime.setValueAtTime(Math.min(0.099, pw / f), t);
    if (noiseRate) v.nz.playbackRate.setValueAtTime(noiseRate, t);
    if (v.wave !== wave) { for (const k in v.w) v.w[k].gain.setValueAtTime(k === wave ? WAVE[k] : 0, t); v.wave = wave; }
  };
  // ADSR: gate on at t, off at tOff (a short "hard restart" before the next note)
  Chip.prototype.gate = function (v, t, tOff, peak, atk, dec, sus, rel) {
    const g = v.env.gain;
    g.setTargetAtTime(peak, t, atk);
    g.setTargetAtTime(peak * sus, t + atk * 3, dec);
    g.setTargetAtTime(0, tOff, rel);
    v.offAt = tOff;
  };
  Chip.prototype.silence = function (t) {
    for (const v of this.v) { for (const p of [v.env.gain, v.saw.frequency, v.tri.frequency, v.dl.delayTime, v.nz.playbackRate]) p.cancelScheduledValues(t); for (const k in v.w) v.w[k].gain.cancelScheduledValues(t); v.wave = null; v.env.gain.setTargetAtTime(0, t, 0.015); }
    this.filt.frequency.cancelScheduledValues(t);
  };

  /* ---------- instruments ---------- */
  const pwLead = (t) => 0.5 + 0.32 * Math.sin(t * 2 * Math.PI * 0.55);
  const pwArp = (t) => 0.5 + 0.22 * Math.sin(t * 2 * Math.PI * 1.4 + 1);
  function lead(chip, t, dur, midi) {
    const v = chip.v[0], n = Math.ceil(dur / FR);
    for (let k = 0; k < n; k++) {
      const tk = t + k * FR, vib = k > 9 ? Math.sin((k - 9) * 0.78) * 0.28 * Math.min(1, (k - 9) / 8) : 0;   // vibrato after 10 frames
      chip.frame(v, tk, midi + vib, "pulse", pwLead(tk));
    }
    chip.gate(v, t, t + Math.max(FR, dur - 0.018), 1, 0.003, 0.14, 0.62, 0.035);
  }
  function arp(chip, t, dur, ch) {
    const v = chip.v[2], n = Math.ceil(dur / FR), tones = ch.iv.slice(0, 3), base = 60 + ch.pc - (ch.pc > 7 ? 12 : 0);
    for (let k = 0; k < n; k++) { const tk = t + k * FR; chip.frame(v, tk, base + tones[k % tones.length], "pulse", pwArp(tk)); }   // 50 Hz arpeggio
    chip.gate(v, t, t + Math.max(FR, dur - 0.012), 0.75, 0.002, 0.09, 0.5, 0.03);
  }
  function bassNote(chip, t, dur, midi, from = 0) {
    const v = chip.v[1], n = Math.ceil(dur / FR), fq = chip.filt.frequency;
    for (let k = from; k < n; k++) {
      const tk = t + k * FR; chip.frame(v, tk, midi, "pulse", 0.42);
      fq.setValueAtTime(380 + 2400 * Math.exp(-(k - from) / 3.2), tk);   // filter sweep, the squelchy chip bass
    }
  }
  // drum wave tables on the bass voice: [wave, midi, noise rate] per frame
  const KICK = [["noise", 60, 0.9], ["pulse", 58], ["pulse", 51], ["pulse", 45], ["pulse", 40]];
  const SNARE = [["noise", 60, 1], ["pulse", 55], ["noise", 60, 0.75], ["noise", 60, 0.6], ["noise", 60, 0.5], ["noise", 60, 0.42], ["noise", 60, 0.36]];
  function drum(chip, t, dur, tab, root) {
    const v = chip.v[1], fq = chip.filt.frequency;
    tab.forEach(([w, m, nr], k) => { const tk = t + k * FR; chip.frame(v, tk, m, w, 0.5, nr); fq.setValueAtTime(9000, tk); });
    if (root != null) { bassNote(chip, t, dur, root, tab.length); chip.gate(v, t, t + Math.max(FR, dur - 0.012), 1, 0.001, 0.12, 0.6, 0.025); }   // the kick ends in the bass note
    else chip.gate(v, t, t + Math.min(dur - 0.01, tab.length * FR), 0.9, 0.001, 0.1, 0.9, 0.02);
  }

  /* ---------- player ---------- */
  function Player(ctx, dest) { this.chip = new Chip(ctx, dest); this.s = null; }
  Player.prototype.play = function (s, t) { this.chip.silence(t); this.s = s; this.step = 0; this.next = t + 0.06; };
  Player.prototype.stop = function (t) { this.s = null; this.chip.silence(t); };
  const runLen = (pat, i, BL) => { let n = 1; while (i + n < BL && pat[i + n] === ".") n++; return n; };
  Player.prototype.until = function (tEnd) {
    const s = this.s, chip = this.chip;
    if (!s) return;
    const sd = 60 / s.bpm / 4;
    while (this.next < tEnd) {
      const t = this.next, step = this.step, BL = s.bar, st = step % BL, bar = Math.floor(step / BL) % s.chords.length;
      const cs = s.chords[bar], ch = cs.length > 1 && st >= BL / 2 ? cs[1] : cs[0];
      // lead
      const ev = s.mel.get(step % s.melLen);
      if (ev && ev.midi != null) lead(chip, t, ev.dur * sd, ev.midi);
      // bass and drums
      const b = s.bass[st];
      if (b && b !== ".") {
        let root = 36 + ch.pc; if (root > 43) root -= 12;
        const dur = runLen(s.bass, st, BL) * sd;
        if (b === "K") drum(chip, t, dur, KICK, root);
        else if (b === "S") drum(chip, t, dur, SNARE, null);
        else { const m = b === "O" ? root + 12 : b === "5" ? root + 7 : b === "b" ? root + 6 : root; bassNote(chip, t, dur, m); chip.gate(chip.v[1], t, t + Math.max(FR, dur - 0.012), 1, 0.001, 0.12, 0.6, 0.025); }
      }
      // arpeggio chords
      const a = s.arp[st];
      if (a === "x") arp(chip, t, runLen(s.arp, st, BL) * sd, ch);
      this.next += sd; this.step++;
    }
  };
  // a short tune on the lead voice (round clear, game over, highscore)
  Player.prototype.jingle = function (seq, t) {
    this.stop(t);
    let x = t + 0.03;
    for (const [m, d] of seq) { lead(this.chip, x, d * 0.95, m - 12); x += d; }
  };
  XA.SID = { Player, prep, fromOld, SID_SONGS, MAP };

  /* ---------- hooking into the game's audio ---------- */
  let player = null;
  const cache = {};
  function song(name) {
    if (cache[name]) return cache[name];
    const key = MAP[name] || name;
    const def = SID_SONGS[key];
    return (cache[name] = def ? prep(def) : A.SONGS[name] ? fromOld(A.SONGS[name]) : null);
  }
  function ensure() {
    if (!A.ctx) return null;
    if (!player) { player = new Player(A.ctx, A.musicBus); setInterval(() => { if (A.ctx) player.until(A.ctx.currentTime + 0.2); }, 25); }
    return player;
  }
  let playing = null;
  A.playSong = function (name) {
    if (A.songName === name && (!A.ctx || playing === name)) return;
    A.songName = name;
    if (!A.ctx) { A.pendingSong = name; return; }
    const p = ensure(), s = song(name);
    playing = name;
    if (!s) { p.stop(A.ctx.currentTime); return; }
    if (A.ctx.state === "suspended") A.ctx.resume();
    p.play(s, A.ctx.currentTime);
  };
  A.stopMusic = function () { playing = null; A.songName = null; A.pendingSong = null; if (player && A.ctx) player.stop(A.ctx.currentTime); };
  const JINGLES = {
    clear: [[72, 0.12], [76, 0.12], [79, 0.12], [84, 0.36], [83, 0.12], [84, 0.6]],
    gameover: [[69, 0.4], [65, 0.4], [62, 0.4], [57, 1.2]],
    rank: [[72, 0.15], [76, 0.15], [79, 0.15], [84, 0.45], [79, 0.15], [84, 0.9]],
  };
  A.jingle = function (name) {
    if (!A.ctx || !JINGLES[name]) return;
    playing = null; A.songName = null; A.pendingSong = null;
    ensure().jingle(JINGLES[name], A.ctx.currentTime);
  };
})(window.XA);
