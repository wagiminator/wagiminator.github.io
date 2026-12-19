/* BEDSIDE MANOR: songs and sound effects. All tunes are original. */
"use strict";

(function (XA) {
  const A = XA.Audio, DR = A.DR;
  const { osc, noise, notes } = A.fx;
  DR.swing = { k: "x.....x...x.....", s: "....x.......x..x", h: "x.xxx.xxx.xxx.xx" };
  DR.shuffle = { k: "x.....x.x.......", s: "....x.......x...", h: "x..x..x..x..x..x" };
  Object.assign(A.SONGS, {
    // a jaunty waltz-time-ish lounge tune for the title
    title: { bpm: 112, drums: DR.swing, bass: "R...5...O...5...", arp: 2, pad: true, lead: "soft",
      chords: "C Am Dm G C Am F G",
      mel: "e6:2 g6:2 c7:4 b6:2 a6:2 g6:4 e6:2 f6:2 a6:4 g6:2 f6:2 d6:4 f6:2 a6:2 b6:4 a6:2 g6:2 f6:4 " +
        "e6:2 g6:2 c7:4 d7:2 c7:2 a6:4 f6:2 a6:2 c7:4 b6:2 a6:2 g6:4 b5:2 d6:2 f6:2 g6:2 c6:8" },
    // light corridor music while you build
    ward: { bpm: 104, drums: DR.shuffle, bass: "R...R.5.O...5...", arp: 2, pad: true, lead: "soft", leads: ["soft", "koto", "square"],
      chords: "F Dm Gm C F Dm Bb C",
      mel: "a5:4 c6:2 f6:2 a6:4 g6:2 f6:2 d6:4 f6:2 e6:2 f6:4 a6:4 bb5:2 d6:2 g6:4 bb6:4 a6:2 g6:2 e6:4 g6:4 c6:8 " +
        "a5:2 c6:2 f6:4 a6:2 g6:2 f6:4 d6:2 f6:2 a6:4 f6:4 d6:4 bb5:2 d6:2 f6:4 d6:4 bb5:4 g6:4 e6:4 c6:4 bb5:4",
      B: { chords: "Bb C Am Dm Gm C F F",
        mel: "d6:4 f6:2 bb6:2 f6:4 d6:4 e6:4 g6:2 c7:2 g6:4 e6:4 a6:4 e6:2 c6:2 e6:4 a6:4 f6:8 d6:8 " +
          "bb6:2 a6:2 g6:2 f6:2 d6:4 g6:4 e6:2 f6:2 g6:2 bb6:2 c7:8 a6:4 c7:2 a6:2 f6:4 c6:4 f6:12 r:4" },
      C: { chords: "Dm Dm Bb Bb Gm Gm C C" } },
    ward2: { bpm: 100, drums: DR.shuffle, bass: "R...5...R..5O...", arp: 1, pad: true, lead: "koto", leads: ["koto", "soft", "square"],
      chords: "G Em Am D G Em C D",
      mel: "d6:2 g6:2 a6:4 b6:2 g6:2 d6:4 e6:2 g6:2 a6:4 b6:2 g6:2 e6:4 c6:2 e6:2 g6:4 a6:2 e6:2 c6:4 d6:4 f#6:4 a6:8 " +
        "b6:2 a6:2 g6:4 d6:2 g6:2 b6:4 g6:2 e6:2 b5:4 e6:4 g6:4 e6:2 g6:2 a6:4 c7:2 b6:2 g6:4 f#6:4 a6:4 d6:8",
      B: { chords: "C D Bm Em Am D G G",
        mel: "g6:4 e6:2 c6:2 e6:4 g6:4 f#6:4 d6:2 a5:2 d6:4 f#6:4 f#6:2 d6:2 b5:4 d6:4 f#6:4 g6:8 b6:8 " +
          "a6:2 g6:2 e6:4 c6:4 e6:4 d6:2 e6:2 f#6:4 a6:4 c7:4 b6:4 a6:2 g6:2 d6:4 g6:4 g6:16" },
      C: { chords: "Am Am Em Em C C D D" } },
    // brisk morning rounds
    ward3: { bpm: 108, drums: DR.bounce, bass: "R..R5...R..R5.O.", arp: 1, pad: true, lead: "square", leads: ["square", "soft", "koto"],
      chords: "D F#m G A D F#m Em A",
      mel: "f#6:2 a6:2 d7:4 a6:4 f#6:4 c#7:4 a6:2 f#6:2 a6:4 c#7:4 b6:2 a6:2 g6:2 d6:2 g6:4 b6:4 a6:8 e6:4 c#6:4 " +
        "d6:2 f#6:2 a6:2 c#7:2 d7:4 a6:4 f#6:4 a6:4 c#7:4 a6:4 g6:2 f#6:2 e6:2 b5:2 e6:4 g6:4 a6:4 c#7:4 e7:4 c#7:4",
      B: { chords: "G G D D Em Em A A",
        mel: "b6:4 d7:4 b6:2 a6:2 g6:4 d6:4 g6:4 b6:8 a6:4 f#6:4 a6:2 b6:2 a6:4 f#6:4 d6:4 a5:8 " +
          "g6:4 b6:4 e7:4 d7:4 b6:2 a6:2 g6:2 e6:2 b5:8 c#6:2 e6:2 a6:2 c#7:2 e7:4 c#7:4 a6:4 g6:4 e6:4 c#6:4" },
      C: { chords: "Bm Bm G G Em Em A A" } },
    // the night shift: slow and a little moody
    ward4: { bpm: 96, drums: DR.breaks, bass: "R.....R...5.....", arp: 2, pad: true, lead: "soft", leads: ["soft", "saw", "koto"],
      chords: "Cm Ab Eb Bb Cm Ab Fm G",
      mel: "g5:4 c6:4 eb6:4 d6:2 c6:2 c6:4 eb6:4 ab6:8 g6:2 f6:2 eb6:2 bb5:2 eb6:4 g6:4 f6:8 d6:4 bb5:4 " +
        "c6:2 d6:2 eb6:2 g6:2 c7:4 bb6:4 ab6:4 g6:2 f6:2 eb6:4 c6:4 f6:2 ab6:2 c7:2 ab6:2 f6:4 c6:4 b5:4 d6:4 g6:4 f6:4",
      B: { chords: "Ab Ab Bb Bb Gm Gm Cm Cm",
        mel: "eb6:4 ab6:4 c7:4 ab6:4 ab6:2 g6:2 f6:2 g6:2 eb6:8 d6:4 f6:4 bb6:4 f6:4 bb6:2 ab6:2 g6:2 ab6:2 f6:8 " +
          "g6:4 bb6:4 d7:4 bb6:4 d7:2 c7:2 bb6:2 a6:2 g6:8 eb6:4 g6:4 c7:4 g6:4 c7:12 r:4" },
      C: { chords: "Fm Fm Cm Cm Ab Ab G G" } },
    over: { bpm: 100, drums: DR.calm, bass: "R...5...R...5...", arp: 2, pad: true, lead: "soft",
      chords: "C G Am F C G F C", mel: "e6:4 g6:4 c7:8 b6:4 g6:4 d6:8 c6:4 e6:4 a6:8 f6:4 a6:4 c7:8 e7:4 d7:4 c7:4 g6:4 a6:4 f6:4 g6:8 e6:4 d6:4 c6:16" },
  });

  const ding = (t, f, v = 0.07, d = 0.35) => { osc(t, "sine", f, f, d, v); osc(t, "sine", f * 2.01, f * 2.01, d * 0.6, v * 0.35); };
  Object.assign(A.SFX, {
    select: (t) => osc(t, "sine", 880, 1320, 0.06, 0.07),
    tool: (t) => { osc(t, "triangle", 600, 900, 0.05, 0.06); },
    build: (t) => { noise(t, 0.18, "lowpass", 900, 200, 1, 0.3); osc(t, "triangle", 160, 90, 0.16, 0.12); osc(t + 0.08, "square", 1400, 1400, 0.03, 0.03); },
    room: (t) => { noise(t, 0.3, "lowpass", 1200, 200, 1, 0.3); notes(t + 0.1, [67, 72, 76], "triangle", 0.07, 0.05, 0.25); },
    demolish: (t) => { noise(t, 0.45, "lowpass", 1500, 120, 1, 0.35); osc(t, "square", 110, 50, 0.3, 0.06); },
    deny: (t) => { osc(t, "square", 220, 160, 0.14, 0.05); osc(t + 0.09, "square", 180, 130, 0.14, 0.04); },
    coin: (t) => { ding(t, 1760, 0.025, 0.08); ding(t + 0.05, 2349, 0.022, 0.12); },
    cash: (t) => { ding(t, 1568, 0.05, 0.12); ding(t + 0.06, 2093, 0.05, 0.2); },
    cure: (t) => notes(t, [72, 76, 79, 84], "sine", 0.07, 0.07, 0.3),
    fail: (t) => notes(t, [72, 68, 65], "triangle", 0.12, 0.05, 0.3),
    zap: (t) => { osc(t, "sawtooth", 200, 1600, 0.25, 0.05); noise(t, 0.3, "highpass", 3000, 6000, 1, 0.1); },
    boing: (t) => { osc(t, "sine", 180, 520, 0.18, 0.12); osc(t + 0.15, "sine", 520, 260, 0.2, 0.08); },
    can: (t) => { noise(t, 0.08, "bandpass", 3000, 1500, 3, 0.15); osc(t, "triangle", 900, 700, 0.06, 0.04); },
    flush: (t) => { noise(t, 0.9, "lowpass", 1800, 300, 1, 0.25, 0.4); },
    hire: (t) => notes(t, [76, 79, 84], "triangle", 0.07, 0.06, 0.25),
    chime: (t) => { ding(t, 988, 0.05, 0.3); ding(t + 0.22, 784, 0.05, 0.3); ding(t + 0.44, 659, 0.05, 0.45); },
    month: (t) => notes(t, [72, 79, 84, 88], "triangle", 0.08, 0.06, 0.3),
    news: (t) => { ding(t, 988, 0.04, 0.15); ding(t + 0.08, 1319, 0.04, 0.2); },
    bad: (t) => { ding(t, 659, 0.04, 0.18); ding(t + 0.12, 523, 0.04, 0.25); },
    menuMove: (t) => ding(t, 784, 0.04, 0.08),
    menuOk: (t) => { ding(t, 880, 0.05, 0.1); ding(t + 0.06, 1175, 0.05, 0.14); },
    menuBack: (t) => { ding(t, 1175, 0.05, 0.1); ding(t + 0.06, 880, 0.05, 0.14); },
    secret: (t) => notes(t, [72, 79, 84, 88, 91, 96, 100], "sine", 0.06, 0.07, 0.4),
    secretOff: (t) => notes(t, [84, 79, 72, 67], "sine", 0.07, 0.07, 0.3),
  });
  A.GAP.coin = 0.3; A.GAP.can = 0.3; A.GAP.flush = 1; A.GAP.zap = 0.5; A.GAP.boing = 0.5; A.GAP.chime = 3; A.GAP.bad = 1;

  /* ---------- the public address: recorded announcements through the hospital loudspeaker ---------- */
  // plain audio elements, so it also works when index.html is opened straight from the disk
  const clips = {}, PA_KEYS = ["welcome", "needGP", "needRecep", "needRoom", "breakdown", "queue", "cured", "litter", "vip", "month", "emergency", "epidemic", "quake", "raise"];
  let paPlaying = null;
  A.paClip = function (key) {
    if (!PA_KEYS.includes(key)) return false;
    if (!A.voiceOn || A.muted) return true;
    let a = clips[key];
    if (!a) { a = clips[key] = new Audio("snd/pa_" + key + ".mp3"); a.preload = "auto"; }
    if (paPlaying && !paPlaying.paused) return true;   // never talk over itself
    a.volume = Math.min(1, 0.25 + A.sfxVol * 0.9);
    try { a.currentTime = 0; } catch (e) { /* not loaded yet */ }
    const p = a.play(); paPlaying = a;
    // the music steps back while the loudspeaker talks
    if (A.musicBus && A.ctx) {
      const g = A.musicBus.gain, t = A.ctx.currentTime, v = A.musicVol * 0.5;
      g.cancelScheduledValues(t); g.setTargetAtTime(v * 0.35, t, 0.15);
      a.onended = a.onpause = () => g.setTargetAtTime(A.musicVol * 0.5, A.ctx.currentTime, 0.4);
    }
    if (p && p.catch) p.catch(() => { paPlaying = null; A.say(D_PA(key)); });
    return true;
  };
  const D_PA = (k) => (XA.D && XA.D.PA[k]) || "";
})(window.XA);
