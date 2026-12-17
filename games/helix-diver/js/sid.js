/* HELIX DIVER: a small SID-style synthesizer and tracker.
   Three voices like the C64's sound chip: triangle, sawtooth, pulse (with pulse-width modulation) and noise,
   SID-like ADSR envelopes, per-frame (50 Hz) arpeggios, vibrato, slides and wave tables, hard restart and one
   resonant filter that the voices can be routed through. A tune is rendered once into a sample buffer. */
"use strict";

(function (root) {
  const SID = {};
  const FRAME_HZ = 50;
  // SID envelope rates in milliseconds for the 16 register values
  const ATT = [2, 8, 16, 24, 38, 56, 68, 80, 100, 250, 500, 800, 1000, 3000, 5000, 8000];
  const DEC = [6, 24, 48, 72, 114, 168, 204, 240, 300, 750, 1500, 2400, 3000, 9000, 15000, 24000];
  const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CHORD = {
    "": [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], sus2: [0, 2, 7],
    dim: [0, 3, 6], aug: [0, 4, 8], 5: [0, 7, 12], m9: [0, 3, 7, 14], add9: [0, 4, 7, 14], m6: [0, 3, 7, 9],
  };
  SID.mtof = mtof;

  /* ---------- Parsing ----------
     A pattern is a string of tokens, each with a length in rows:
       c4:2  note (sharps with #: f#3)        r:2  rest (release)        -:2  hold the last note
       ~e4:4 slide from the last note          @lead  switch instrument   Am4:8  chord (arpeggio of its notes), Am+4 with the octave
       K S H  drum hits (kick, snare, hat; their instruments come from the song)   !c0.4 / !s0.02  filter cutoff / sweep */
  function parseNote(tok) {
    const m = /^([a-g])(#?)(-?\d)$/.exec(tok);
    if (!m) return null;
    return NOTE[m[1]] + (m[2] ? 1 : 0) + (+m[3] + 1) * 12;
  }
  function parseChord(tok) {
    // a "+" before the octave adds the root an octave up: the full, bubbling C64 arpeggio
    const m = /^([A-G])(#?)(m9|m7|maj7|m6|sus4|sus2|dim|aug|add9|7|5|m|)(\+?)(\d)$/.exec(tok);
    if (!m) return null;
    const root = NOTE[m[1].toLowerCase()] + (m[2] ? 1 : 0) + (+m[5] + 1) * 12;
    const notes = CHORD[m[3]].map((i) => root + i);
    if (m[4]) notes.push(root + 12);
    return notes;
  }
  function parse(str, transpose = 0) {
    const ev = [];
    for (const raw of str.trim().split(/\s+/)) {
      if (!raw) continue;
      if (raw[0] === "@") { ev.push({ ins: raw.slice(1), len: 0 }); continue; }
      if (raw[0] === "!") { ev.push({ fx: raw[1], v: parseFloat(raw.slice(2)), len: 0 }); continue; }
      const [tok, l] = raw.split(":"), len = l ? +l : 1;
      if (tok === "r") ev.push({ rest: true, len });
      else if (tok === "-") ev.push({ hold: true, len });
      else if (tok === "K" || tok === "S" || tok === "H" || tok === "T") ev.push({ drum: tok, len });
      else {
        const slide = tok[0] === "~", t2 = slide ? tok.slice(1) : tok;
        const n = parseNote(t2);
        if (n !== null) { ev.push({ note: n + transpose, slide, len }); continue; }
        const ch = parseChord(t2);
        if (ch) { ev.push({ note: ch[0] + transpose, arp: ch.map((x) => x - ch[0]), len }); continue; }
        throw new Error("SID: bad token " + raw);
      }
    }
    return ev;
  }
  // expand a channel's order list ("A A B+5 ...") into one flat event list
  function expand(song, list) {
    const out = [];
    for (const item of list.trim().split(/\s+/)) {
      const m = /^([A-Za-z0-9_]+)([+-]\d+)?(?:\*(\d+))?$/.exec(item);
      if (!m) throw new Error("SID: bad order " + item);
      const src = song.pat[m[1]];
      if (src == null) throw new Error("SID: no pattern " + m[1]);
      const rep = m[3] ? +m[3] : 1;
      for (let k = 0; k < rep; k++) out.push(...parse(src, m[2] ? +m[2] : 0));
    }
    return out;
  }

  /* ---------- Voices ---------- */
  function polyblep(t, dt) {
    if (t < dt) { t /= dt; return t + t - t * t - 1; }
    if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
    return 0;
  }
  function makeVoice() {
    return { ph: 0, f: 0, base: 0, wave: "p", pw: 0.5, env: 0, stage: "off", gate: false, ins: null, insName: "", lfsr: 0x7ffff8, nz: 0, nzPh: 0,
      frame: 0, arp: null, slideFrom: 0, slideT: 0, slideLen: 0, vibT: 0, pwDir: 1, held: 0, a: 0, d: 0, s: 0, r: 0, flt: false, vol: 1, wt: null, drum: false };
  }
  function envRates(v, ins) {
    v.a = 1 / (ATT[ins.a] / 1000); v.d = DEC[ins.d] / 1000; v.s = ins.s / 15; v.r = DEC[ins.r] / 1000;
  }
  function trigger(v, ins, note, arp, slide) {
    v.ins = ins; envRates(v, ins);
    v.wave = ins.wave; v.flt = !!ins.flt; v.vol = ins.vol == null ? 1 : ins.vol; v.wt = ins.wt || null; v.drum = !!ins.wt;
    if (slide && v.base) { v.slideFrom = v.base; v.slideT = 0; v.slideLen = ins.glide || 6; } else v.slideLen = 0;
    v.base = note; v.arp = arp || ins.arp || null; v.frame = 0; v.vibT = 0;
    if (!slide || v.stage === "off" || v.stage === "release") {
      v.pw = ins.pw == null ? 0.5 : ins.pw; v.pwDir = 1;
      v.stage = "attack"; v.gate = true;
      if (ins.hr !== false) v.env = Math.min(v.env, 0.02);   // hard restart: the envelope starts from (almost) silence
      if (ins.reset) v.ph = 0;
    }
  }
  function release(v) { if (v.stage !== "off") v.stage = "release"; v.gate = false; }

  // once per 50 Hz frame: arpeggio, wave table, vibrato, slide and pulse width
  function frameUpdate(v) {
    const ins = v.ins;
    if (!ins || v.stage === "off") return;
    let n = v.base, wave = v.wave;
    if (v.wt) {
      const step = v.wt[Math.min(v.frame, v.wt.length - 1)];
      wave = step[0]; n = step[1] > 20 ? step[1] : v.base + step[1];
      if (step[2] != null) v.pw = step[2];
      if (v.frame >= v.wt.length - 1 && step[3]) release(v);
    } else if (v.arp && v.arp.length > 1) {
      const sp = ins.arpSpeed || 1;
      n += v.arp[Math.floor(v.frame / sp) % v.arp.length];
    }
    if (v.slideLen) {
      v.slideT++;
      const k = Math.min(1, v.slideT / v.slideLen);
      n = v.slideFrom + (n - v.base) + (v.base - v.slideFrom) * k;
      if (k >= 1) v.slideLen = 0;
    }
    if (ins.vib && v.frame >= (ins.vibDelay || 0)) {
      v.vibT += 1 / FRAME_HZ;
      n += Math.sin(v.vibT * TAU2 * (ins.vibSpeed || 5.5)) * ins.vib * Math.min(1, (v.frame - (ins.vibDelay || 0)) / 12);
    }
    if (ins.pws) {
      v.pw += ins.pws * v.pwDir;
      const lo = ins.pwMin == null ? 0.08 : ins.pwMin, hi = ins.pwMax == null ? 0.92 : ins.pwMax;
      if (v.pw > hi) { v.pw = hi; v.pwDir = -1; }
      if (v.pw < lo) { v.pw = lo; v.pwDir = 1; }
    }
    v.curWave = wave;
    v.f = mtof(n);
    v.frame++;
  }
  const TAU2 = Math.PI * 2;

  /* ---------- Rendering ----------
     song: { speed (frames per row), ins: {name: {...}}, pat: {...}, intro: [3 order lists] (optional), ch: [3 order lists],
             drums: {K, S, H, T: instrument names}, filter: {cut, res, mode}, start: [3 instrument names], once (no loop), vol } */
  function Renderer(song, sr) {
    const intro = song.intro ? song.intro.map((o) => expand(song, o)) : [[], [], []];
    const body = song.ch.map((o) => expand(song, o));
    const rowsOf = (ev) => ev.reduce((a, e) => a + e.len, 0);
    const introRows = Math.max(...intro.map(rowsOf)), bodyRows = Math.max(...body.map(rowsOf));
    this.chans = intro.map((ev, c) => ev.concat(body[c]));
    this.loopIdx = intro.map((ev) => ev.length);     // where each channel's events start again when the tune loops
    this.song = song; this.sr = sr;
    this.speed = song.speed || 6;
    this.frames = (introRows + bodyRows) * this.speed;
    this.spf = sr / FRAME_HZ;
    this.tail = song.once ? 1.6 : 0;
    this.total = Math.ceil(this.frames * this.spf + this.tail * sr);
    this.out = new Float32Array(this.total);
    this.loopStart = song.once ? 0 : Math.round(introRows * this.speed * this.spf);
    this.loopEnd = song.once ? this.total : Math.round(this.frames * this.spf);
    this.voices = [makeVoice(), makeVoice(), makeVoice()];
    this.pos = this.chans.map(() => ({ i: 0, left: 0, hr: false }));
    this.cur = song.start ? song.start.slice() : [null, null, null];
    this.flt = Object.assign({ cut: 0.5, res: 0.3, mode: "lp", sweep: 0 }, song.filter || {});
    this.lp = 0; this.bp = 0; this.fr = 0; this.sample = 0;
    this.vol = song.vol == null ? 0.3 : song.vol;
    this.endFrame = this.frames + Math.ceil(this.tail * FRAME_HZ);
  }
  Renderer.prototype.nextTimed = function (c, k) {
    const ev = this.chans[c];
    for (let n = 0; n < ev.length + 2; n++) {
      if (k >= ev.length) { if (this.song.once) return null; k = this.loopIdx[c]; }
      if (!(ev[k].ins || ev[k].fx)) return ev[k];
      k++;
    }
    return null;
  };
  // render up to n frames; returns true when the tune is complete
  Renderer.prototype.run = function (n) {
    const { song, chans, pos, voices, cur, flt, speed, frames, spf, total, out, sr } = this;
    const ins = song.ins, dt = 1 / sr;
    const stop = Math.min(this.endFrame, this.fr + n);
    for (; this.fr < stop; this.fr++) {
      const fr = this.fr;
      if (fr < frames && fr % speed === 0) {
        for (let c = 0; c < 3; c++) {
          const ev = chans[c], p = pos[c], v = voices[c];
          while (p.left <= 0 && p.i < ev.length) {
            const e = ev[p.i++];
            if (e.ins) { cur[c] = e.ins; continue; }
            if (e.fx === "c") { flt.cut = e.v; continue; }
            if (e.fx === "s") { flt.sweep = e.v; continue; }
            if (e.fx === "r") { flt.res = e.v; continue; }
            if (e.rest) release(v);
            else if (e.drum) trigger(v, ins[song.drums[e.drum]], v.base || 48, null, false);
            else if (e.note != null) {
              const I = ins[cur[c]];
              if (!I) throw new Error("SID: no instrument " + cur[c]);
              trigger(v, I, e.note, e.arp, e.slide);
            }
            p.left = e.len;
          }
          p.left--;
          // a fresh note after this row (also across the loop point)? Then the gate goes off in the row's last frame.
          const nx = p.left === 0 ? this.nextTimed(c, p.i) : null;
          p.hr = !!(nx && (nx.note != null || nx.drum) && !nx.slide);
        }
      }
      for (let c = 0; c < 3; c++) {
        const v = voices[c];
        if (fr < frames && pos[c].hr && fr % speed === speed - 1 && v.ins && v.ins.hr !== false && v.stage !== "off") { release(v); v.r = 0.004; }
        if (fr === frames - 1 && song.once) release(v);
        frameUpdate(v);
      }
      flt.cut = Math.max(0.01, Math.min(0.98, flt.cut + flt.sweep));
      // filter (Chamberlin state variable); cutoff 0..1 maps to about 30 Hz..12 kHz
      const fc = 30 * Math.pow(400, flt.cut);
      const F = 2 * Math.sin(Math.PI * Math.min(fc, sr / 6) / sr), Q = 1.6 - flt.res * 1.45;
      const n0 = Math.round(this.sample), n1 = Math.min(total, Math.round(this.sample + spf));
      let lp = this.lp, bp = this.bp;
      for (let i = n0; i < n1; i++) {
        let dry = 0, wet = 0;
        for (let c = 0; c < 3; c++) {
          const v = voices[c];
          if (v.stage === "off") continue;
          if (v.stage === "attack") { v.env += v.a * dt; if (v.env >= 1) { v.env = 1; v.stage = "decay"; } }
          else if (v.stage === "decay") { v.env -= (v.env - v.s) * Math.min(1, (dt / v.d) * 5); if (v.env - v.s < 0.001) { v.env = v.s; v.stage = "sustain"; } }
          else if (v.stage === "release") { v.env -= v.env * Math.min(1, (dt / v.r) * 5); if (v.env < 0.0005) { v.env = 0; v.stage = "off"; continue; } }
          const inc = v.f * dt; v.ph += inc; if (v.ph >= 1) v.ph -= 1;
          let s;
          const w = v.curWave || v.wave;
          if (w === "p") { const pw = v.pw; s = ((v.ph < pw ? 1 : -1) + polyblep(v.ph, inc) - polyblep((v.ph - pw + 1) % 1, inc)) * 0.85; }
          else if (w === "s") s = 2 * v.ph - 1 - polyblep(v.ph, inc);
          else if (w === "t") s = 4 * Math.abs(v.ph - 0.5) - 1;
          else if (w === "n") {
            v.nzPh += inc * 8;
            while (v.nzPh >= 1) { v.nzPh -= 1; const b = ((v.lfsr >> 22) ^ (v.lfsr >> 17)) & 1; v.lfsr = ((v.lfsr << 1) | b) & 0x7fffff; v.nz = ((v.lfsr >> 15) & 0xff) / 127.5 - 1; }
            s = v.nz;
          } else s = 0;
          s *= v.env * v.vol;
          if (v.flt) wet += s; else dry += s;
        }
        lp += F * bp; const hp = wet - lp - Q * bp; bp += F * hp;
        const fo = flt.mode === "lp" ? lp : flt.mode === "bp" ? bp : hp;
        let o = (dry + fo) * this.vol;
        o = o > 1.4 ? 1.4 : o < -1.4 ? -1.4 : o;
        out[i] = o - (o * o * o) * 0.16;   // gentle saturation, never above 1
      }
      this.lp = lp; this.bp = bp;
      this.sample += spf;
    }
    return this.fr >= this.endFrame;
  };
  SID.Renderer = Renderer;
  // render a whole tune at once (tests, short jingles)
  // smooth the loop seam: the last 15 ms fade into what precedes the loop start, which runs on into it without a jump
  Renderer.prototype.finish = function () {
    const n = Math.round(this.sr * 0.015), d = this.out, s0 = this.loopStart, e = this.loopEnd;
    if (!this.song.once && s0 >= n) for (let i = 0; i < n; i++) { const w = (i + 1) / n; d[e - n + i] = d[e - n + i] * (1 - w) + d[s0 - n + i] * w; }
    return { data: d, loopStart: s0, loopEnd: e, sr: this.sr };
  };
  SID.render = function (song, sr = 32000) {
    const r = new Renderer(song, sr);
    r.run(1e9);
    return r.finish();
  };

  SID.parse = parse;
  if (typeof module !== "undefined" && module.exports) module.exports = SID;
  else root.SID = SID;
})(typeof window !== "undefined" ? (window.XA = window.XA || {}) : this);
