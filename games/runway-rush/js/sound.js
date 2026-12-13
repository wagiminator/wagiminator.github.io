/* RUNWAY RUSH: the songs (one per airport) and sound effects. All tunes are original. */
"use strict";

(function (XA) {
  const A = XA.Audio, DR = A.DR;
  const { osc, noise, notes } = A.fx;
  Object.assign(A.SONGS, {
    title: { bpm: 118, drums: DR.bounce, bass: "R..R..5.R..R..O.", arp: 1, pad: true, lead: "square",
      chords: "C Am F G C Am Dm G",
      mel: "g5:2 c6:2 e6:2 g6:2 e6:4 c6:4 a5:2 c6:2 e6:2 a6:2 g6:8 f6:2 e6:2 d6:2 c6:2 a5:4 c6:4 b5:2 d6:2 g6:4 f6:4 d6:4 " +
        "e6:2 g6:2 c7:4 b6:2 a6:2 g6:4 e6:2 c6:2 a5:4 c6:4 e6:4 d6:2 e6:2 f6:4 a6:4 g6:2 f6:2 e6:2 d6:2 c6:8" },
    meadow: { bpm: 124, drums: DR.funk, bass: "R..R.5..O..R.5.R", arp: 1, pad: false, lead: "square",
      chords: "F C Dm Bb F C Bb C",
      mel: "a5:2 c6:2 f6:2 c6:2 a5:2 c6:2 f6:4 g6:2 e6:2 c6:2 e6:2 g6:8 a6:2 f6:2 d6:2 f6:2 a6:4 f6:4 g6:2 f6:2 d6:2 bb5:2 d6:8 " +
        "c6:2 f6:2 a6:2 c7:2 a6:4 f6:4 e6:2 g6:2 c7:4 g6:4 e6:4 d6:2 f6:2 bb6:4 a6:2 g6:2 f6:4 g6:2 a6:2 g6:8" },
    desert: { bpm: 112, drums: DR.taiko, bass: "R..R..R.R..5..O.", arp: 2, pad: true, lead: "koto",
      chords: "Am Am G G F F E E",
      mel: "a5:2 c6:2 e6:4 d6:2 c6:2 b5:2 a5:2 g5:4 b5:4 d6:8 f5:2 a5:2 c6:4 b5:2 a5:2 g#5:2 b5:2 e6:8 r:8 " +
        "e6:2 d6:2 c6:2 b5:2 c6:4 a5:4 d6:2 c6:2 b5:2 a5:2 b5:4 g5:4 c6:2 b5:2 a5:2 g5:2 a5:4 f5:4 g#5:4 b5:4 e6:8" },
    snow: { bpm: 108, drums: DR.calm, bass: "R...5...R...O...", arp: 2, pad: true, lead: "soft",
      chords: "G Em C D G Em Am D",
      mel: "d6:4 b5:2 g5:2 b5:4 d6:4 e6:4 g6:4 e6:8 c6:4 e6:2 g6:2 e6:4 c6:4 d6:4 f#6:4 a6:8 " +
        "b6:4 a6:2 g6:2 d6:4 b5:4 e6:2 f#6:2 g6:4 b6:4 g6:4 a6:2 g6:2 e6:4 c6:2 e6:2 d6:4 f#6:4 g6:8" },
    shop: { bpm: 100, drums: DR.calm, bass: "R...5...R...5...", arp: 2, pad: true, lead: "soft",
      chords: "Fmaj7 Em7 Dm7 Cmaj7", mel: "a5:4 c6:4 e6:8 g5:4 b5:4 d6:8 f5:4 a5:4 c6:8 e5:4 g5:4 b5:8" },
    rush: { bpm: 150, drums: DR.drive, bass: "R.O.R.O.5.O.R.O.", arp: 1, pad: false, lead: "saw",
      chords: "Am F G E", mel: "a5:2 c6:2 e6:2 a6:2 g6:2 e6:2 c6:2 e6:2 f6:2 e6:2 d6:2 c6:2 b5:2 g#5:2 e5:4" },
    clear: { bpm: 126, drums: DR.bounce, bass: "R...5...R...5...", arp: 2, pad: true, lead: "square",
      chords: "C F G C", mel: "c6:2 e6:2 g6:4 e6:2 g6:2 c7:8 a6:2 g6:2 f6:4 d6:4 g6:8 e6:2 f6:2 g6:4 b6:4 c7:16" },
  });
  A.AIRPORT_SONGS = ["meadow", "desert", "snow"];

  const ding = (t, f, v = 0.07, d = 0.35) => { osc(t, "sine", f, f, d, v); osc(t, "sine", f * 2.01, f * 2.01, d * 0.6, v * 0.35); };
  Object.assign(A.SFX, {
    select: (t) => { osc(t, "sine", 880, 1320, 0.06, 0.08); },
    order: (t) => { ding(t, 988, 0.07, 0.18); ding(t + 0.07, 1319, 0.06, 0.22); },
    deny: (t) => { osc(t, "square", 220, 160, 0.16, 0.06); osc(t + 0.09, "square", 180, 130, 0.16, 0.05); },
    queue: (t) => ding(t, 1175, 0.05, 0.15),
    touchdown: (t) => { noise(t, 0.35, "bandpass", 2600, 900, 3, 0.18); noise(t + 0.12, 0.25, "bandpass", 2400, 900, 3, 0.12); },
    engine: (t) => { noise(t, 1.6, "lowpass", 300, 2600, 1.5, 0.22, 0.2); osc(t, "sawtooth", 70, 160, 1.4, 0.05); },
    approach: (t) => noise(t, 1.2, "lowpass", 1400, 300, 1, 0.12),
    taxi: (t) => osc(t, "sawtooth", 90, 110, 0.4, 0.025),
    done: (t) => { ding(t, 1047); ding(t + 0.1, 1568, 0.06); },
    match: (t) => notes(t, [76, 79, 84, 88], "triangle", 0.06, 0.09, 0.25),
    combo: (t) => notes(t, [72, 76, 79, 84, 88], "square", 0.045, 0.05, 0.18),
    coin: (t) => { ding(t, 1568, 0.06, 0.12); ding(t + 0.06, 2093, 0.06, 0.2); },
    divert: (t) => { osc(t, "sawtooth", 420, 180, 0.6, 0.07); noise(t, 0.8, "lowpass", 1200, 200, 1, 0.12); },
    grumpy: (t) => { osc(t, "square", 300, 200, 0.12, 0.05); osc(t + 0.12, "square", 260, 170, 0.15, 0.05); },
    tick: (t) => osc(t, "square", 1400, 1400, 0.03, 0.05),
    star: (t) => notes(t, [84, 88, 91, 96], "sine", 0.06, 0.08, 0.3),
    buy: (t) => notes(t, [72, 79, 84, 91], "triangle", 0.05, 0.08, 0.25),
    fail: (t) => notes(t, [67, 63, 60, 55], "square", 0.16, 0.06, 0.3),
    menuMove: (t) => ding(t, 784, 0.04, 0.08),
    menuOk: (t) => { ding(t, 880, 0.05, 0.1); ding(t + 0.06, 1175, 0.05, 0.14); },
    menuBack: (t) => { ding(t, 1175, 0.05, 0.1); ding(t + 0.06, 880, 0.05, 0.14); },
    secret: (t) => notes(t, [72, 79, 84, 88, 91, 96, 100], "sine", 0.06, 0.07, 0.4),
    secretOff: (t) => notes(t, [84, 79, 72, 67], "sine", 0.07, 0.07, 0.3),
  });
  A.GAP.taxi = 0.3; A.GAP.select = 0.05;
})(window.XA);
