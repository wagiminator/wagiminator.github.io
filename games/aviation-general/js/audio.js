/* Aviation General: synthesized sound effects and a quiet drum-and-pad loop (Web Audio API) */
"use strict";

(function (MG) {
  const Store = MG.Store;
  const A = (MG.Audio = { ctx: null, sfxVol: Store.get("sfxVol", 0.7), musicVol: Store.get("musicVol", 0.35), muted: Store.get("muted", false), last: {} });

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC());
    // everything a little louder (+4.4 dB), with a limiter in front of the speakers so that explosions do not clip
    A.master = ctx.createGain(); A.master.gain.value = A.muted ? 0 : A.BOOST;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.25;
    A.master.connect(lim); lim.connect(ctx.destination);
    A.sfxBus = ctx.createGain(); A.sfxBus.gain.value = A.sfxVol; A.sfxBus.connect(A.master);
    A.musBus = ctx.createGain(); A.musBus.gain.value = A.musicVol * A.MUSIC_BOOST; A.musBus.connect(A.master);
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
    A.startMusic();
  };
  A.BOOST = 1.65; A.MUSIC_BOOST = 1.25;
  A.toggleMute = () => { A.muted = !A.muted; Store.set("muted", A.muted); if (A.master) A.master.gain.value = A.muted ? 0 : A.BOOST; };

  function noise(t, dur, f0, f1, vol, type = "lowpass", q = 0.7, dest) {
    const ctx = A.ctx, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = A.noiseBuf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(dest || A.sfxBus); n.start(t); n.stop(t + dur + 0.05);
  }
  function tone(t, dur, f0, f1, vol, type = "sine", dest) {
    const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || A.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  // a sound source that also feeds the echo
  function wet(amount) { const g = A.ctx.createGain(); g.connect(A.sfxBus); const s = A.ctx.createGain(); s.gain.value = amount; g.connect(s); s.connect(A.verbIn); return g; }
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


  /* ---------- movement sounds: as long as the move is shown, from where the unit is on screen ----------
     kind: tracks, wheels, foot, heli, uav; heavy: 0 (light) … 1 (main battle tank); pan: -1 left … 1 right */
  A.move = function (kind, dur, heavy = 0.5, pan = 0) {
    if (!A.ctx || A.muted) return;
    // the sound lingers for about a second after the unit stops, fading away
    const ctx = A.ctx, t = ctx.currentTime + 0.01, D = Math.max(0.35, dur), TAIL = 1.0, T = D + TAIL;
    const fade = (tt) => (tt < t + D ? 1 : Math.max(0.05, 1 - (tt - t - D) / TAIL));
    // levels balanced against the weapon sounds (offline render): movement stays below the shots
    const out = ctx.createGain(); out.gain.value = { tracks: 0.55, wheels: 0.8, foot: 2.4, heli: 3.4, uav: 1.5 }[kind] || 1;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); out.connect(p); p.connect(A.sfxBus); } else out.connect(A.sfxBus);
    const send = ctx.createGain(); send.gain.value = 0.3; out.connect(send); send.connect(A.verbIn);
    // a sustained voice with fade in and fade out
    const env = (node, vol, fadeIn = 0.15, fadeOut = TAIL) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + fadeIn);
      g.gain.setValueAtTime(vol, t + T - fadeOut); g.gain.exponentialRampToValueAtTime(0.0001, t + T);
      node.connect(g); g.connect(out); return g;
    };
    const osc = (type, f, f1) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.linearRampToValueAtTime(f1, t + Math.min(T, 1.2)); o.start(t); o.stop(t + T + 0.05); return o; };
    const lfo = (rate, depth, target) => { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = rate; g.gain.value = depth; l.connect(g); g.connect(target); l.start(t); l.stop(t + T + 0.05); };
    const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const hiss = () => { const n = ctx.createBufferSource(); n.buffer = A.noiseBuf; n.loop = true; n.start(t, Math.random()); n.stop(t + T + 0.05); return n; };
    const ticks = (rate, fn) => { for (let k = 0, n = Math.floor(T * rate); k < n; k++) fn(t + k / rate + Math.random() * 0.25 / rate, k); };
    if (kind === "tracks" || kind === "wheels") {
      const tr = kind === "tracks", f0 = tr ? 42 - 10 * heavy : 62, f1 = tr ? 50 - 10 * heavy : 92;
      // diesel engine: a sawtooth growl, low-passed, with a slow throb
      const e = osc("sawtooth", f0, f1), lp = filt("lowpass", tr ? 420 : 650, 1.2); e.connect(lp);
      const eg = env(lp, tr ? 0.16 + 0.06 * heavy : 0.12); lfo(tr ? 7 : 11, 0.04, eg.gain);
      const sub = osc("sine", f0 / 2, f1 / 2); env(sub, tr ? 0.12 + 0.08 * heavy : 0.05);
      // exhaust and ground noise
      const n = hiss(), nl = filt("lowpass", tr ? 260 : 900, 0.8); n.connect(nl); env(nl, tr ? 0.10 : 0.07);
      if (tr) {
        // the tracks
        const R = Math.random;
        // a short squeal of metal on metal: a gliding, slightly wavering tone, filtered narrow
        const squeal = (tt, d, fa, fb, vol, vib = 30) => {
          const o = ctx.createOscillator(), bp = filt("bandpass", (fa + fb) / 2, 5), g = ctx.createGain();
          o.type = "triangle"; o.frequency.setValueAtTime(fa, tt); o.frequency.linearRampToValueAtTime(fb, tt + d);
          const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib; lg.gain.value = fa * 0.012; l.connect(lg); lg.connect(o.frequency);
          g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(vol, tt + Math.min(0.03, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, tt + d);
          o.connect(bp); bp.connect(g); g.connect(out); o.start(tt); o.stop(tt + d + 0.02); l.start(tt); l.stop(tt + d + 0.02);
        };
        // a heavy clatter of the links, the long groan of the road wheels and now and then a short squeak
        ticks(11 - 3 * heavy, (tt) => { const f = fade(tt) * fade(tt); noise(tt, 0.07, 1700, 800, (0.05 + 0.02 * heavy) * f, "bandpass", 3, out); noise(tt + 0.015, 0.04, 600, 300, 0.04 * f, "bandpass", 2, out); });
        ticks(0.9, (tt) => squeal(tt + R() * 0.3, 0.35 + R() * 0.2, 900 + R() * 200, 1150 + R() * 200, 0.026 * fade(tt), 18));
        ticks(2.5, (tt) => { if (R() < 0.4) squeal(tt, 0.08, 2200 + R() * 500, 2500, 0.016 * fade(tt), 40); });
      } else {
        // tyres on the road
        const r = hiss(), rb = filt("bandpass", 1100, 0.6); r.connect(rb); env(rb, 0.035, 0.4);
      }
    } else if (kind === "foot") {
      // a squad marching in step at 120 steps a minute; even a short move is heard as at least four steps,
      // the last ones falling quiet as the squad halts
      const rate = 2, n = Math.max(4, Math.ceil((D + 0.5) * rate)), R = Math.random;
      for (let k = 0; k < n; k++) {
        const tt = t + 0.05 + k / rate, f = k < n - 2 ? 1 : k === n - 2 ? 0.6 : 0.3, left = k % 2 === 0;
        // heavy combat boots on soft ground, deep and muffled; every boot lands within a few milliseconds
        for (let b = 0; b < 5; b++) { const bt = tt + R() * 0.02; noise(bt, 0.16, left ? 340 : 300, 80, 0.12 * f, "lowpass", 0.9, out); noise(bt + 0.01, 0.05, 900, 500, 0.012 * f, "bandpass", 1.5, out); }
        tone(tt, 0.13, left ? 72 : 66, 42, 0.16 * f, "sine", out);
      }
    } else if (kind === "heli") {
      // main rotor blade slap ("wop-wop") and the buzz of the tail rotor
      ticks(6.2, (tt) => { const f = fade(tt); noise(tt, 0.09, 700, 180, 0.13 * f, "lowpass", 1.4, out); tone(tt, 0.08, 85, 55, 0.07 * f, "sine", out); });
      const w = hiss(), wl = filt("lowpass", 500, 0.7); w.connect(wl); const wg = env(wl, 0.07, 0.25); lfo(6.2, 0.03, wg.gain);
      const tr = hiss(), tbp = filt("bandpass", 380, 3); tr.connect(tbp); const tg = env(tbp, 0.03, 0.25); lfo(28, 0.02, tg.gain);
    } else if (kind === "uav") {
      // a small two-stroke engine and propeller, buzzing with a slight wobble
      const e = osc("sawtooth", 150, 165), lp = filt("lowpass", 1800, 1.5); e.connect(lp);
      const g = env(lp, 0.04, 0.2); lfo(5, 3, e.frequency);
      const p = osc("square", 300, 330), pl = filt("bandpass", 900, 2); p.connect(pl); env(pl, 0.012, 0.2);
    }
  };


  /* ---------- aircraft passing over: the transport for the paratroopers and the attack drone swarm ----------
     kind: turboprop (A400M), jet (Il-76, C-17, Y-20), swarm (one-way attack drones); dur: the flight on screen;
     peak: share of the flight when it is closest (over the drop zone); p0, p1: pan at start and end */
  A.flight = function (kind, dur, peak = 0.5, p0 = -0.6, p1 = 0.6, n = 6) {
    if (!A.ctx || A.muted) return;
    const ctx = A.ctx, t = ctx.currentTime + 0.01, swarm = kind === "swarm";
    const tc = t + dur * peak, tail = swarm ? 0.12 : 1.4, T = dur + tail;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    if (swarm) { // growing louder all the way in, cut off at the impact
      out.gain.exponentialRampToValueAtTime(0.35, t + 0.25); out.gain.exponentialRampToValueAtTime(1, t + dur);
      out.gain.exponentialRampToValueAtTime(0.0001, t + dur + tail);
    } else { // far away, overhead, far away again
      out.gain.exponentialRampToValueAtTime(0.25, t + Math.min(0.4, dur * 0.2)); out.gain.exponentialRampToValueAtTime(1, tc);
      out.gain.exponentialRampToValueAtTime(0.3, t + dur); out.gain.exponentialRampToValueAtTime(0.0001, t + T);
    }
    let dest = out;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, p0)), t); p.pan.linearRampToValueAtTime(Math.max(-0.9, Math.min(0.9, p1)), t + dur); out.connect(p); p.connect(A.sfxBus); } else out.connect(A.sfxBus);
    const send = ctx.createGain(); send.gain.value = swarm ? 0.25 : 0.45; out.connect(send); send.connect(A.verbIn);
    const R = Math.random;
    const src = (node, stop = T) => { node.start(t); node.stop(t + stop + 0.05); return node; };
    const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const hiss = () => { const s = ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true; return s; };
    const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    // the pitch is a little higher while it comes in and lower once it has passed (Doppler)
    const doppler = (param, f) => { param.setValueAtTime(f * 1.05, t); param.setValueAtTime(f * 1.05, tc - 0.25); param.linearRampToValueAtTime(f * 0.93, tc + 0.35); };
    if (kind === "turboprop") {
      // four turboprops with eight-blade propellers: a deep, beating drone and the roar of the props
      for (let e = 0; e < 2; e++) {
        const o = src(ctx.createOscillator()); o.type = "sawtooth"; doppler(o.frequency, 92 + e * 2.3);
        const lp = filt("lowpass", 700, 1.2), g = gain(0.09); o.connect(lp); lp.connect(g); g.connect(dest);
      }
      const h = src(ctx.createOscillator()); h.type = "triangle"; doppler(h.frequency, 184); const hg = gain(0.03); h.connect(hg); hg.connect(dest);
      const n1 = src(hiss()), b1 = filt("bandpass", 450, 0.6), g1 = gain(0.22); n1.connect(b1); b1.connect(g1); g1.connect(dest); doppler(b1.frequency, 450);
      const n2 = src(hiss()), l2 = filt("lowpass", 160, 0.7), g2 = gain(0.3); n2.connect(l2); l2.connect(g2); g2.connect(dest);
    } else if (kind === "jet") {
      // four turbofans: a broad roar with a low rumble, the roar's colour falling as it passes
      const n1 = src(hiss()), b1 = filt("bandpass", 900, 0.45), g1 = gain(0.3); n1.connect(b1); b1.connect(g1); g1.connect(dest); doppler(b1.frequency, 900);
      const n2 = src(hiss()), l2 = filt("lowpass", 220, 0.7), g2 = gain(0.35); n2.connect(l2); l2.connect(g2); g2.connect(dest);
      const n3 = src(hiss()), l3 = filt("lowpass", 2400, 0.5), g3 = gain(0.05); n3.connect(l3); l3.connect(g3); g3.connect(dest); doppler(l3.frequency, 2400);
    } else if (swarm) {
      // a swarm of drones with small two-stroke engines: buzzing, slightly out of tune with each other
      for (let k = 0; k < n; k++) {
        const f = 105 + R() * 40;
        const o = src(ctx.createOscillator(), dur + tail); o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.04, t + dur);
        const l = src(ctx.createOscillator(), dur + tail), lg = gain(2 + R() * 3); l.frequency.value = 5 + R() * 4; l.connect(lg); lg.connect(o.frequency);
        const lp = filt("lowpass", 1400, 1.5), g = gain(0.045); o.connect(lp); lp.connect(g); g.connect(dest);
      }
      const nb = src(hiss(), dur + tail), bp = filt("bandpass", 700, 1.2), gb = gain(0.07); nb.connect(bp); bp.connect(gb); gb.connect(dest);
    }
  };

  A.sfx = function (name) {
    if (!A.ctx || A.muted) return;
    const now = A.ctx.currentTime;
    if (A.last[name] && now - A.last[name] < 0.06) return;
    A.last[name] = now;
    const t = now + 0.01;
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
      case "cannon": A.last[name] = 0; A.sfx("tankgun"); break;
      case "flak": A.last[name] = 0; A.sfx("revolver"); break;
      case "missile": A.last[name] = 0; A.sfx("heliatgm"); break;
      case "artillery": A.last[name] = 0; A.sfx("howitzer"); break;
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
    }
  };
  MG.sfx = A.sfx;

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
  A.setSfxVol = (v) => { A.sfxVol = v; Store.set("sfxVol", v); if (A.sfxBus) A.sfxBus.gain.value = v; };
  A.setMusicVol = (v) => { A.musicVol = v; Store.set("musicVol", v); if (A.musBus) A.musBus.gain.value = v * A.MUSIC_BOOST; };
})(window.MG);
