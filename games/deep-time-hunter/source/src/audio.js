// Sound: recorded-style effects from files, 3D positioned; footsteps are synthesized
export class Audio {
  constructor() {
    this.ctx = null; this.buf = {}; this.loops = {}; this.vol = 0.8;
    this.tracks = {}; this.musicWant = null; this.musicVol = 0.5; this.duck = 1;
  }
  async init(base, names) {
    if (this.ctx) return;
    this.base = base;
    const C = window.AudioContext || window.webkitAudioContext;
    this.ctx = new C();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.vol;
    this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4;
    this.master.connect(this.comp).connect(c.destination);
    // a long, soft reverb for distance
    const len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.verb = c.createConvolver(); this.verb.buffer = ir;
    this.verbIn = c.createGain(); this.verbIn.gain.value = 0.5;
    this.verbIn.connect(this.verb).connect(this.master);
    await Promise.all(names.map(async (n) => {
      try { const r = await fetch(base + n + ".mp3"); if (!r.ok) return; this.buf[n] = await c.decodeAudioData(await r.arrayBuffer()); } catch (e) { /* missing sound */ }
    }));
  }
  resume() { if (this.ctx && this.ctx.state !== "running") this.ctx.resume(); }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  listener(cam) {
    if (!this.ctx) return;
    const L = this.ctx.listener, p = cam.position, f = cam.getWorldDirection(this._f || (this._f = cam.position.clone()));
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
  }
  // play a sound, optionally at a world position
  play(name, { pos = null, gain = 1, rate = 1, ref = 25, verb = 0.25, loop = false } = {}) {
    const c = this.ctx, b = this.buf[name];
    if (!c || !b) return null;
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); s.loop = loop;
    const g = c.createGain(); g.gain.value = gain;
    let out = g;
    s.connect(g);
    if (pos) {
      const p = c.createPanner(); p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = ref; p.maxDistance = 3000; p.rolloffFactor = 1;
      if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z);
      g.connect(p); out = p;
    }
    out.connect(this.master);
    if (verb > 0) { const v = c.createGain(); v.gain.value = verb; out.connect(v).connect(this.verbIn); }
    s.start();
    return { src: s, gain: g };
  }
  loop(name, gain) {
    if (this.loops[name] || !this.buf[name]) return;
    this.loops[name] = this.play(name, { gain, loop: true, verb: 0 });
  }
  loopGain(name, g) { const l = this.loops[name]; if (l) l.gain.gain.setTargetAtTime(g, this.ctx.currentTime, 0.3); }
  stopLoops() { for (const k in this.loops) { try { this.loops[k].src.stop(); } catch (e) { /* stopped */ } } this.loops = {}; }
  // music: long pieces streamed from <audio> elements, cross-faded; null fades out
  music(name) { this.musicWant = name; }
  updateMusic(dt) {
    if (!this.base) return;
    if (this.musicWant && !this.tracks[this.musicWant]) {
      const el = document.createElement("audio"); el.src = this.base + this.musicWant + ".mp3"; el.loop = true; el.preload = "auto"; el.volume = 0;
      this.tracks[this.musicWant] = { el, v: 0 };
    }
    for (const k in this.tracks) {
      const t = this.tracks[k], want = k === this.musicWant ? this.vol * this.musicVol * this.duck : 0;
      t.v += Math.sign(want - t.v) * Math.min(Math.abs(want - t.v), dt * 0.35);
      t.el.volume = Math.max(0, Math.min(1, t.v));
      if (t.v > 0.001 && t.el.paused) { const p = t.el.play(); if (p && p.catch) p.catch(() => {}); }
      else if (t.v <= 0.001 && !t.el.paused) t.el.pause();
    }
  }
  // soft footstep: filtered noise burst
  step(kind, loud = 1) {
    const c = this.ctx; if (!c) return;
    const len = 0.16, b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const t = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, kind === "water" ? 1.2 : 3) * (t < 0.04 ? t / 0.04 : 1); }
    const s = c.createBufferSource(); s.buffer = b;
    const f = c.createBiquadFilter(); f.type = kind === "water" ? "bandpass" : "lowpass"; f.frequency.value = kind === "water" ? 1400 : 700 + Math.random() * 500; f.Q.value = 0.8;
    const g = c.createGain(); g.gain.value = 0.22 * loud;
    s.connect(f).connect(g).connect(this.master); s.start();
  }
}
