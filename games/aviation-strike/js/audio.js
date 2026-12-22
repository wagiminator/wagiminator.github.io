/* Aviation Strike: the sound – recorded-style effects (assets/sound/sfx.mp3, one file with all of them), loops for
   rotors, engines and the open land, three pieces of music (title, calm, fight; the battle mixes the last two by how much
   is going on) and the voices of the soldiers, one file per army: German for the Bundeswehr, Russian, American English
   and Mandarin. Far sounds arrive later, darker and from their side. While the files are loading, or when they cannot be
   loaded (file://), the effects and a quiet drum-and-pad loop are synthesized (Web Audio API). */
"use strict";

(function (AS) {
  const Store = AS.Store;
  const A = (AS.Audio = { ctx: null, sfxVol: Store.get("sfxVol", 0.7), musicVol: Store.get("musicVol", 0.35), muted: Store.get("muted", false), voices: Store.get("voices", true), last: {} });

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC());
    A.master = ctx.createGain(); A.master.gain.value = A.muted ? 0 : 1; 
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.22; // many shots at once stay clear
    A.master.connect(comp); comp.connect(ctx.destination);
    A.sfxBus = ctx.createGain(); A.sfxBus.gain.value = A.sfxVol; A.sfxBus.connect(A.master);
    A.musBus = ctx.createGain(); A.musBus.gain.value = A.musicVol; A.musBus.connect(A.master);
    const len = ctx.sampleRate * 1.5, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noiseBuf = buf;
    // outdoor echo: a convolution reverb with a long, dark, slightly uneven tail (valleys and tree lines)
    const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.6), ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d2 = ir.getChannelData(ch);
      for (let i = 0; i < d2.length; i++) {
        const t = i / ctx.sampleRate;
        const slap = Math.exp(-Math.pow((t - 0.32 - ch * 0.05) / 0.03, 2)) * 0.6 + Math.exp(-Math.pow((t - 0.71 + ch * 0.04) / 0.05, 2)) * 0.35;
        d2[i] = (Math.random() * 2 - 1) * (Math.exp(-t * 2.2) * 0.5 + slap);
      }
    }
    A.verb = ctx.createConvolver(); A.verb.buffer = ir;
    const dark = ctx.createBiquadFilter(); dark.type = "lowpass"; dark.frequency.value = 1400;
    A.verbIn = ctx.createGain(); A.verbIn.gain.value = 1.6;
    A.verbIn.connect(A.verb); A.verb.connect(dark); dark.connect(A.sfxBus);
    loadFiles();
  };

  /* ---------- the sound files ---------- */
  // start and length (s) of each effect in sfx.mp3, of each loop in loops.mp3, and the loop of the music
  const SFX = {"tankgun":[0.05,1.9],"howitzer":[2.07,3.3],"explode":[5.49,4.0],"explode2":[9.61,2.881],"impact":[12.611,2.9],"distant":[15.631,3.6],"autocannon":[19.351,1.767],"mg":[21.239,1.656],"chaingun":[23.015,1.787],"revolver":[24.922,1.512],"rifle":[26.554,1.35],"rifle2":[28.024,0.96],"atgm":[29.104,3.2],"heliatgm":[32.424,2.6],"sam":[35.144,3.462],"mlrs":[38.726,5.6],"collapse":[44.446,3.6],"hitmetal":[48.166,1.3],"plane":[49.586,5.9]};
  const LOOPS = {"rotor":[0.35,6.35],"engine":[7.3,6.35],"birds":[14.25,7.85],"front":[22.7,7.35]};
  const MUSIC = {"theme":[0,75.05],"calm":[0.3,82.9441],"fight":[0.3,85.4441]};
  // loudness and other names: [file, volume, speed]
  const USE = { tankgun: ["tankgun", 0.95], howitzer: ["howitzer", 0.9], explode: ["explode", 1], impact: ["impact", 0.8], autocannon: ["autocannon", 0.75], mg: ["mg", 0.55], chaingun: ["chaingun", 0.65], revolver: ["revolver", 0.65], rifle: ["rifle", 0.42], atgm: ["atgm", 0.6], heliatgm: ["heliatgm", 0.62], rockets: ["heliatgm", 0.6, 1.25], manpads: ["atgm", 0.5, 1.18], sam: ["sam", 0.75], mlrs: ["mlrs", 0.7], mine: ["impact", 0.8, 0.9], plane: ["plane", 0.6], collapse: ["collapse", 0.6], hitmetal: ["hitmetal", 0.55] };
  let sfxBuf = null; const musBuf = {};
  const grab = (name, rate) => fetch("assets/sound/" + name + ".mp3").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((ab) => { const c = rate && window.OfflineAudioContext ? new OfflineAudioContext(2, 1, rate) : A.ctx; return new Promise((ok, no) => c.decodeAudioData(ab, ok, no)); });
  function loadFiles() {
    if (typeof fetch === "undefined" || location.protocol === "file:") { A.startMusic(); return; }
    grab("sfx").then((b) => { sfxBuf = b; }).catch(() => {});
    grab("loops").then((b) => { for (const k in LOOPS) loopNode(b, k); }).catch(() => {});
    A.scene(A.want || "title");
  }
  // one of the loops, silent until it is needed
  const loopG = {};
  function loopNode(b, k) {
    const ctx = A.ctx, n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = b; n.loop = true; n.loopStart = LOOPS[k][0]; n.loopEnd = LOOPS[k][0] + LOOPS[k][1]; g.gain.value = 0;
    n.connect(g); g.connect(A.sfxBus); n.start(0, LOOPS[k][0] + Math.random() * 3); loopG[k] = g;
  }

  /* ---------- music ---------- */
  const trk = {}; let tens = 0;
  function track(k) {
    if (trk[k]) return trk[k];
    const t = (trk[k] = { g: A.ctx.createGain(), n: null }); t.g.gain.value = 0; t.g.connect(A.musBus);
    grab("music_" + k, 32000).then((b) => { musBuf[k] = b; if (trk[k] !== t) return; const n = (t.n = A.ctx.createBufferSource()); n.buffer = b; n.loop = true; n.loopStart = MUSIC[k][0]; n.loopEnd = MUSIC[k][0] + MUSIC[k][1]; n.connect(t.g); n.start(0, MUSIC[k][0]); })
      .catch(() => { if (!A.synth) { A.synth = true; A.startMusic(); } });
    return t;
  }
  function drop(k) { const t = trk[k]; if (!t) return; delete trk[k]; delete musBuf[k]; t.g.gain.setTargetAtTime(0, A.ctx.currentTime, 0.7); setTimeout(() => { if (t.n) try { t.n.stop(); } catch (e) { /* not started */ } t.g.disconnect(); }, 3500); }
  A.scene = function (k) { // "title" or "battle"
    A.want = k; if (!A.ctx || location.protocol === "file:") return;
    const now = A.ctx.currentTime;
    if (k === "title") { drop("calm"); drop("fight"); track("theme").g.gain.setTargetAtTime(0.9, now, 0.8); for (const l of ["birds", "front"]) if (loopG[l]) loopG[l].gain.setTargetAtTime(0, now, 0.5); }
    else { drop("theme"); track("calm"); track("fight"); }
  };
  A.battle = (on) => { tens = 0; A.scene(on ? "battle" : "title"); };
  A.tension = (v) => { tens = Math.min(1.6, tens + v); };
  // each frame of a battle: the fight fades in quickly and dies away slowly
  A.mood = function (dt, height) {
    tens = Math.max(0, tens - dt * 0.075);
    if (!A.ctx || !trk.calm) return;
    const f = Math.min(1, Math.max(0, (tens - 0.35) / 0.5)), now = A.ctx.currentTime;
    trk.calm.g.gain.setTargetAtTime(0.85 * Math.cos(f * Math.PI / 2), now, 1.1); trk.fight.g.gain.setTargetAtTime(0.8 * Math.sin(f * Math.PI / 2), now, 0.9);
    if (loopG.birds) { loopG.birds.gain.setTargetAtTime(0.30 * Math.max(0, 1 - tens) * Math.min(1, 260 / height), now, 0.8); loopG.front.gain.setTargetAtTime(0.05 + 0.10 * Math.min(1, tens), now, 1.5); }
  };
  A.toggleVoices = () => { A.voices = !A.voices; Store.set("voices", A.voices); };
  A.toggleMute = () => { A.muted = !A.muted; Store.set("muted", A.muted); if (A.master) A.master.gain.value = A.muted ? 0 : 1; };

  function noise(t, dur, f0, f1, vol, type = "lowpass", q = 0.7, dest) {
    const ctx = A.ctx, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = A.noiseBuf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(dest || OUT || A.sfxBus); n.start(t); n.stop(t + dur + 0.05);
  }
  function tone(t, dur, f0, f1, vol, type = "sine", dest) {
    const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || OUT || A.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  // a sound source that also feeds the echo
  function wet(amount) { const g = A.ctx.createGain(); g.connect(OUT || A.sfxBus); const s = A.ctx.createGain(); s.gain.value = amount * VOL; g.connect(s); s.connect(A.verbIn); return g; }
  // one shot: a sharp crack, a body of filtered noise and a low thump
  function shot(t, o) {
    const out = wet(o.verb == null ? 0.6 : o.verb);
    if (o.crack) noise(t, o.crackDur || 0.04, 9000, 2500, o.crack, "highpass", 0.7, out);
    if (o.body) noise(t, o.bodyDur || 0.25, o.bodyF || 2200, o.bodyF1 || 150, o.body, "lowpass", 0.8, out);
    if (o.thump) tone(t, o.thumpDur || 0.3, o.thumpF || 110, o.thumpF1 || 35, o.thump, "sine", out);
  }
  // a rocket motor: ignition pop, then a roaring hiss that sweeps and fades as it flies away
  function rocket(t, dur, vol, f0, f1, out) {
    noise(t, 0.08, 3000, 400, vol * 1.2, "lowpass", 0.7, out);
    noise(t + 0.02, dur, f0, f1, vol * 2.8, "bandpass", 0.9, out);
    noise(t + 0.02, dur * 0.8, 6000, 2500, vol * 0.9, "highpass", 0.7, out);
  }
  function chop(t, dur, rate, vol) { for (let k = 0; k < dur * rate; k++) noise(t + k / rate, 0.06, 900, 200, vol, "lowpass"); }

  // vol: 0..1, e.g. from the distance to the camera; pan: -1..1; far: 0 (close) .. 1 (far: later and darker)
  let OUT = null, VOL = 1;
  A.sfx = function (name, vol = 1, pan = 0, far = 0) {
    if (!A.ctx || A.muted || vol < 0.03) return;
    const now = A.ctx.currentTime;
    if (A.last[name] && now - A.last[name] < 0.06) return;
    A.last[name] = now;
    const use = USE[name];
    if (sfxBuf && use) {
      let k = use[0]; if (far > 0.8 && (k === "explode" || k === "impact" || k === "tankgun" || k === "howitzer")) k = "distant"; else if (k === "explode" && Math.random() < 0.45) k = "explode2"; else if (k === "rifle" && Math.random() < 0.4) k = "rifle2";
      sample(k, now + 0.005 + far * 0.55, use[1] * vol * (k === "distant" ? 1.5 : 1), (use[2] || 1) * (0.94 + Math.random() * 0.12), pan, far); return;
    }
    const t = now + 0.01;
    VOL = vol; OUT = A.ctx.createGain(); OUT.gain.value = vol; OUT.connect(A.sfxBus);
    try { play(name, t); } finally { OUT = null; VOL = 1; }
  };
  let live = 0;
  function sample(k, t, vol, rate, pan, far) {
    if (live > 26) return;
    const ctx = A.ctx, n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = sfxBuf; n.playbackRate.value = rate; g.gain.value = vol; let o = n;
    if (far > 0.12) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 9000 * Math.pow(0.09, far); o.connect(f); o = f; }
    o.connect(g); o = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); o.connect(p); o = p; }
    o.connect(A.sfxBus); const w = ctx.createGain(); w.gain.value = 0.10 + far * 0.25; o.connect(w); w.connect(A.verbIn);
    n.start(t, SFX[k][0], SFX[k][1]); live++; n.onended = () => { live--; w.disconnect(); };
  }
  function play(name, t) {
    switch (name) {
      case "click": tone(t, 0.05, 900, 700, 0.08, "square"); break;
      case "select": tone(t, 0.07, 600, 900, 0.07, "triangle"); break;
      case "deny": tone(t, 0.12, 220, 160, 0.1, "square"); break;
      case "engine": noise(t, 0.6, 180, 90, 0.25, "lowpass", 2); tone(t, 0.6, 55, 48, 0.12, "sawtooth"); break;
      case "steps": for (let k = 0; k < 4; k++) noise(t + k * 0.11, 0.05, 1500, 600, 0.06, "bandpass"); break;
      case "rotor": chop(t, 0.7, 14, 0.18); noise(t, 0.7, 3000, 1500, 0.04, "highpass"); break;
      case "uav": tone(t, 0.6, 180, 190, 0.05, "sawtooth"); break;
      /* ---- weapons, one sound per kind of weapon system ---- */
      // 120/125 mm tank gun: a hard crack, a heavy blast and a long rolling echo
      case "tankgun": shot(t, { crack: 0.5, crackDur: 0.05, body: 0.75, bodyDur: 0.6, bodyF: 2600, bodyF1: 60, thump: 0.55, thumpF: 95, thumpF1: 28, thumpDur: 0.6, verb: 0.9 }); break;
      // 25-35 mm autocannon (Puma, Bradley, BMP-3): a measured burst of heavy thuds
      case "autocannon": for (let k = 0; k < 5; k++) shot(t + k * 0.13, { crack: 0.22, body: 0.32, bodyDur: 0.16, bodyF: 2400, bodyF1: 200, thump: 0.22, thumpF: 140, thumpF1: 60, thumpDur: 0.14, verb: 0.5 }); break;
      // heavy machine gun (recon vehicles, APCs): a fast, dry rattle
      case "mg": for (let k = 0; k < 10; k++) shot(t + k * 0.075 + (k % 3) * 0.005, { crack: 0.26, body: 0.26, bodyDur: 0.07, bodyF: 3000, bodyF1: 500, verb: 0.4 }); break;
      // infantry: rifles and a light machine gun, irregular overlapping bursts
      case "rifle": for (let k = 0; k < 14; k++) { const dt = k * 0.07 + Math.random() * 0.05 + (k > 6 ? 0.18 : 0); shot(t + dt, { crack: 0.28 + Math.random() * 0.1, crackDur: 0.025, body: 0.16, bodyDur: 0.05, bodyF: 3500, bodyF1: 700, verb: 0.45 }); } break;
      // revolver / Gatling air-defence gun (Skyranger, Pantsir, M-SHORAD): a buzzing, very fast stream
      case "revolver": for (let k = 0; k < 18; k++) shot(t + k * 0.035, { crack: 0.24, body: 0.26, bodyDur: 0.05, bodyF: 2600, bodyF1: 400, thump: 0.06, thumpF: 160, thumpF1: 90, thumpDur: 0.05, verb: 0.35 }); break;
      // helicopter chain gun (30 mm): short, slower bursts
      case "chaingun": for (let k = 0; k < 8; k++) shot(t + k * 0.1, { crack: 0.22, body: 0.3, bodyDur: 0.09, bodyF: 2400, bodyF1: 300, thump: 0.1, thumpF: 130, thumpF1: 70, thumpDur: 0.08, verb: 0.5 }); break;
      // ground anti-tank missile (Javelin, Spike, Kornet): soft launch pop, then the flight motor hisses away
      case "atgm": { const o = wet(0.5); noise(t, 0.06, 1800, 300, 0.45, "lowpass", 0.7, o); rocket(t + 0.18, 1.1, 0.14, 1800, 700, o); break; }
      // helicopter missile (Hellfire, Spike ER2, HOT, Vikhr): a loud ignition and a long roar
      case "heliatgm": { const o = wet(0.7); rocket(t, 1.3, 0.24, 2200, 500, o); tone(t, 0.25, 160, 60, 0.12, "sine", o); break; }
      // 70 mm rocket pods: a ripple of rockets
      case "rockets": { const o = wet(0.7); for (let k = 0; k < 7; k++) rocket(t + k * 0.09, 0.5, 0.09, 2600, 900, o); break; }
      // shoulder-fired air-defence missile (Stinger, Verba, FN-16): eject pop, short pause, then the motor
      case "manpads": { const o = wet(0.5); noise(t, 0.05, 2500, 500, 0.45, "lowpass", 0.7, o); rocket(t + 0.28, 1.0, 0.15, 2500, 1200, o); break; }
      // vehicle air-defence missile (IRIS-T, Tor, NASAMS, HQ-17): a violent launch blast and a fast climbing roar
      case "sam": { const o = wet(0.85); noise(t, 0.35, 2000, 80, 0.55, "lowpass", 0.7, o); tone(t, 0.4, 80, 30, 0.35, "sine", o); rocket(t + 0.05, 1.6, 0.26, 900, 3200, o); break; }
      // 155/152 mm howitzer: a deep blast with a big, long echo
      case "howitzer": shot(t, { crack: 0.35, crackDur: 0.06, body: 0.7, bodyDur: 0.9, bodyF: 1600, bodyF1: 40, thump: 0.55, thumpF: 75, thumpF1: 22, thumpDur: 0.9, verb: 1.0 }); break;
      // rocket artillery (MARS, Tornado-S, HIMARS, PHL-16): a ripple of heavy rocket launches
      case "mlrs": { const o = wet(0.9); for (let k = 0; k < 6; k++) { const dt = k * 0.22; noise(t + dt, 0.3, 1500, 60, 0.4, "lowpass", 0.7, o); rocket(t + dt + 0.02, 1.0, 0.18, 1200, 2600, o); } break; }
      // the shell arriving far away (indirect fire)
      case "impact": shot(t, { body: 0.5, bodyDur: 0.7, bodyF: 900, bodyF1: 40, thump: 0.4, thumpF: 70, thumpF1: 25, thumpDur: 0.6, verb: 0.9 }); break;
      // old names, still used by a few events
      case "explode": { const o = wet(0.8); noise(t, 1.1, 1100, 35, 0.6, "lowpass", 0.7, o); tone(t, 0.8, 60, 22, 0.45, "sine", o); noise(t + 0.08, 0.6, 3000, 800, 0.08, "bandpass", 0.8, o); break; }
      case "mine": { const o = wet(0.8); noise(t, 0.9, 1400, 40, 0.65, "lowpass", 0.7, o); tone(t, 0.6, 55, 25, 0.4, "sine", o); break; }
      case "drone": tone(t, 0.9, 260, 300, 0.05, "sawtooth"); break;
      case "plane": noise(t, 2.2, 300, 120, 0.2, "lowpass", 1); tone(t, 2.2, 110, 95, 0.05, "sawtooth"); break;
      case "chute": noise(t, 0.4, 800, 300, 0.12, "bandpass"); break;
      case "supply": tone(t, 0.08, 520, 520, 0.08, "triangle"); tone(t + 0.1, 0.12, 780, 780, 0.08, "triangle"); break;
      case "dig": for (let k = 0; k < 3; k++) noise(t + k * 0.15, 0.08, 600, 200, 0.12, "bandpass"); break;
      case "flag": tone(t, 0.12, 523, 523, 0.09, "triangle"); tone(t + 0.12, 0.12, 659, 659, 0.09, "triangle"); tone(t + 0.24, 0.25, 784, 784, 0.09, "triangle"); break;
      case "turn": tone(t, 0.15, 330, 330, 0.07, "triangle"); tone(t + 0.15, 0.2, 440, 440, 0.07, "triangle"); break;
      case "win": [523, 659, 784, 1046].forEach((f, k) => tone(t + k * 0.18, 0.35, f, f, 0.1, "triangle")); break;
      case "lose": [392, 349, 311, 262].forEach((f, k) => tone(t + k * 0.22, 0.4, f, f, 0.1, "triangle")); break;
      case "order": tone(t, 0.05, 700, 820, 0.06, "triangle"); break;
      case "pack": for (let k = 0; k < 4; k++) noise(t + k * 0.12, 0.08, 900, 300, 0.1, "bandpass"); tone(t + 0.5, 0.1, 400, 400, 0.06, "triangle"); break;
      case "alarm": tone(t, 0.12, 880, 880, 0.07, "square"); tone(t + 0.18, 0.12, 880, 880, 0.07, "square"); break;
      case "capture": tone(t, 0.12, 523, 523, 0.09, "triangle"); tone(t + 0.12, 0.12, 659, 659, 0.09, "triangle"); tone(t + 0.24, 0.25, 784, 784, 0.09, "triangle"); break;
      case "lost": tone(t, 0.2, 392, 392, 0.09, "triangle"); tone(t + 0.2, 0.3, 311, 311, 0.09, "triangle"); break;
    }
  }

  /* ---------- engine and rotor loops: their loudness follows what is near the camera ---------- */
  A.loops = null;
  A.setLoops = function (rotor, engine) {
    if (!A.ctx) return;
    if (loopG.rotor) { // the files; with many engines the sound gets fuller, not just louder
      const now = A.ctx.currentTime; loopG.rotor.gain.setTargetAtTime(A.muted ? 0 : 0.42 * (1 - Math.exp(-rotor * 1.5)), now, 0.25); loopG.engine.gain.setTargetAtTime(A.muted ? 0 : 0.40 * (1 - Math.exp(-engine * 1.6)), now, 0.25);
      if (A.loops) { A.loops.rotor.gain.setTargetAtTime(0, now, 0.2); A.loops.engine.gain.setTargetAtTime(0, now, 0.2); }
      return;
    }
    if (!A.loops) {
      const ctx = A.ctx, mk = (f0, q, lfoF, lfoD) => {
        const n = ctx.createBufferSource(); n.buffer = A.noiseBuf; n.loop = true;
        const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = f0; f.Q.value = q;
        const am = ctx.createGain(); am.gain.value = 1 - lfoD;
        const lfo = ctx.createOscillator(); lfo.frequency.value = lfoF; const ld = ctx.createGain(); ld.gain.value = lfoD; lfo.connect(ld); ld.connect(am.gain); lfo.start();
        const g = ctx.createGain(); g.gain.value = 0;
        n.connect(f); f.connect(am); am.connect(g); g.connect(A.sfxBus); n.start();
        return g;
      };
      A.loops = { rotor: mk(520, 1.2, 17, 0.85), engine: mk(160, 2, 9, 0.3) };
    }
    const now = A.ctx.currentTime;
    A.loops.rotor.gain.setTargetAtTime(A.muted ? 0 : Math.min(0.5, rotor) * 0.5, now, 0.25);
    A.loops.engine.gain.setTargetAtTime(A.muted ? 0 : Math.min(0.5, engine) * 0.5, now, 0.25);
  };
  AS.sfx = A.sfx;

  /* ---------- a low, tense loop: muffled drums and a slow minor pad ---------- */
  A.startMusic = function () {
    const ctx = A.ctx;
    const chords = [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 56]];
    let step = 0, next = ctx.currentTime + 0.2;
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const beat = 60 / 84 / 2;
    function sched() {
      while (next < ctx.currentTime + 0.4) {
        const bar = Math.floor(step / 16) % chords.length, s = step % 16;
        if (s === 0) for (const m of chords[bar]) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = mtof(m); f.type = "lowpass"; f.frequency.value = 700; g.gain.setValueAtTime(0.0001, next); g.gain.exponentialRampToValueAtTime(0.03, next + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, next + beat * 16); o.connect(f); f.connect(g); g.connect(A.musBus); o.start(next); o.stop(next + beat * 16 + 0.1); }
        if (s === 0 || s === 6 || s === 10) tone(next, 0.3, 90, 45, 0.25, "sine", A.musBus);
        if (s === 4 || s === 12) noise(next, 0.18, 1800, 600, 0.08, "bandpass", 1, A.musBus);
        if (s % 2 === 1) noise(next, 0.04, 8000, 6000, 0.015, "highpass", 1, A.musBus);
        if (s === 0 && bar % 2 === 1) tone(next, beat * 6, mtof(chords[bar][3] + 12), mtof(chords[bar][3] + 12), 0.02, "triangle", A.musBus);
        next += beat; step++;
      }
    }
    setInterval(sched, 100);
  };

  /* ---------- voices ----------
     one mp3 per army with all its calls one after the other; VOICE gives the start and the length of each call (s) */
  const VOICE = {"DE":{"ack1":[0.0,1.03],"ack2":[1.28,0.673],"ack3":[2.204,0.828],"ack4":[3.281,0.796],"fire":[4.327,0.902],"contact":[5.478,1.896],"losses":[7.624,2.132],"dying":[10.006,2.57],"won":[12.826,1.997],"taken":[15.073,0.858],"lost":[16.181,1.689]},"RU":{"ack1":[0.0,0.901],"ack2":[1.151,0.952],"ack3":[2.353,1.257],"ack4":[3.86,1.533],"fire":[5.643,1.087],"contact":[6.98,1.996],"losses":[9.226,2.318],"dying":[11.794,3.079],"won":[15.123,2.046],"taken":[17.419,1.493],"lost":[19.162,1.815]},"US":{"ack1":[0.0,1.131],"ack2":[1.381,1.198],"ack3":[2.829,1.827],"ack4":[4.906,0.998],"fire":[6.154,1.608],"contact":[8.012,2.112],"losses":[10.374,2.149],"dying":[12.773,2.9],"won":[15.923,1.872],"taken":[18.045,1.825],"lost":[20.12,1.582]},"CN":{"ack1":[0.0,0.881],"ack2":[1.131,1.18],"ack3":[2.561,1.078],"ack4":[3.889,1.558],"fire":[5.697,1.114],"contact":[7.061,2.088],"losses":[9.399,2.124],"dying":[11.773,2.564],"won":[14.587,1.641],"taken":[16.478,1.7],"lost":[18.428,1.325]}};
  A.VOICE = VOICE;
  const vbuf = {}, vload = {};
  let vEnd = 0; // when the current call ends (only one call at a time)
  // fetch and decode the calls of an army (local file first, then the CDN)
  A.loadVoice = function (nat) {
    if (!A.ctx || vbuf[nat] || vload[nat] || !VOICE[nat]) return;
    const f = AS.Assets && AS.Assets.files["voice_" + nat];
    if (!f || typeof fetch === "undefined") return;
    vload[nat] = true;
    const get = (src, next) => fetch(src).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then((ab) => new Promise((ok, no) => A.ctx.decodeAudioData(ab, ok, no)))
      .then((b) => { vbuf[nat] = b; })
      .catch(() => { if (next) get(next, null); });
    get(f.local, f.remote);
  };
  /* say(nat, key, opt): key is a call ("ack" picks one of the four acknowledgements);
     opt.radio: over the radio (own troops, band-limited and a little distorted), otherwise shouted on the battlefield;
     opt.vol: loudness; opt.force: interrupt nothing, but ignore the one-call-at-a-time rule for important calls */
  A.say = function (nat, key, opt = {}) {
    if (!A.ctx || A.muted || !A.voices) return false;
    const b = vbuf[nat]; if (!b) { A.loadVoice(nat); return false; }
    if (key === "ack") key = "ack" + (1 + Math.floor(Math.random() * 4));
    const v = VOICE[nat][key]; if (!v) return false;
    const now = A.ctx.currentTime;
    if (now < vEnd && !opt.force) return false;
    const t = Math.max(now + 0.02, opt.force ? now + 0.02 : vEnd);
    const src = A.ctx.createBufferSource(); src.buffer = b;
    const g = A.ctx.createGain(); g.gain.value = (opt.vol || 1) * 1.3;
    let node = src;
    if (opt.radio !== false) {
      const hp = A.ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 380;
      const lp = A.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
      const sh = A.ctx.createWaveShaper(), cu = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cu[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
      sh.curve = cu;
      node.connect(hp); hp.connect(sh); sh.connect(lp); node = lp;
      // the click and the hiss of the radio before and after the call
      noise(t - 0.06, 0.06, 3000, 2500, 0.05, "bandpass", 0.8, A.sfxBus);
      noise(t + v[1], 0.09, 2600, 1800, 0.06, "bandpass", 0.8, A.sfxBus);
    } else { const lp = A.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600; node.connect(lp); node = lp; node.connect(A.verbIn); }
    node.connect(g); g.connect(A.sfxBus);
    src.start(t, v[0], v[1]);
    vEnd = t + v[1] + 0.15;
    return true;
  };
  A.setSfxVol = (v) => { A.sfxVol = v; Store.set("sfxVol", v); if (A.sfxBus) A.sfxBus.gain.value = v; };
  // menu entries: the loudness in steps
  const STEPS = [0, 0.15, 0.35, 0.6, 1];
  const nextStep = (v) => STEPS[(STEPS.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(STEPS[b] - v) ? i : b), 0) + 1) % STEPS.length];
  const dots = (v) => { const i = STEPS.reduce((b, x, k) => (Math.abs(x - v) < Math.abs(STEPS[b] - v) ? k : b), 0); return i ? "▮".repeat(i) + "▯".repeat(STEPS.length - 1 - i) : "off"; };
  A.musicLabel = () => "Music: " + dots(A.musicVol); A.cycleMusic = () => A.setMusicVol(nextStep(A.musicVol));
  A.sfxLabel = () => "Effects: " + dots(A.sfxVol); A.cycleSfx = () => A.setSfxVol(nextStep(A.sfxVol));
  A.setMusicVol = (v) => { A.musicVol = v; Store.set("musicVol", v); if (A.musBus) A.musBus.gain.value = v; };
})(window.AS);
