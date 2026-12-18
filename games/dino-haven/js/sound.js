/* DINO HAVEN: songs and sound effects. All tunes are original. */
"use strict";

(function (XA) {
  const A = XA.Audio, DR = A.DR;
  const { osc, noise, notes } = A.fx;
  DR.march = { k: "x.......x.x.....", s: "....x.......x...", h: "x...x...x...x..." };
  Object.assign(A.SONGS, {
    title: { bpm: 88, drums: DR.taiko, bass: "R.......5...R...", arp: 2, pad: true, lead: "soft",
      chords: "Dm Bb F C Dm Bb C C",
      mel: "d5:4 a5:4 d6:6 c6:2 bb5:4 f5:4 bb5:8 a5:4 f5:2 a5:2 c6:6 bb5:2 a5:4 g5:4 e5:8 " +
        "f5:2 a5:2 d6:4 e6:4 f6:4 d6:4 bb5:4 c6:2 d6:2 c6:8 g5:4 c6:4 e6:4 g6:4 f6:4 e6:4 c6:8" },
    park: { bpm: 96, drums: DR.calm, bass: "R...5...R..5O...", arp: 2, pad: true, lead: "soft", leads: ["soft", "koto", "square"],
      chords: "G Em C D G Em Am D",
      mel: "b5:4 d6:4 g6:4 f#6:2 e6:2 e6:4 b5:4 e6:4 g6:4 g6:4 e6:4 c6:4 e6:2 d6:2 d6:4 a5:4 d6:4 f#6:4 " +
        "g6:4 f#6:2 e6:2 d6:4 b5:4 e6:2 f#6:2 g6:4 b6:4 g6:4 a6:2 g6:2 e6:4 c6:2 e6:2 a6:4 f#6:4 a6:4 d6:8",
      B: { chords: "C D Bm Em C D G G",
        mel: "c6:4 e6:2 g6:2 e6:4 c6:4 d6:4 f#6:2 a6:2 f#6:4 d6:4 b5:2 d6:2 f#6:4 d6:4 b5:4 e6:8 g6:4 e6:4 " +
          "g6:2 e6:2 c6:4 e6:2 g6:2 c7:4 a6:4 f#6:2 d6:2 a6:4 d7:4 b6:4 g6:2 d6:2 g6:4 b6:4 g6:16" },
      C: { chords: "Am Am Em Em C C D D" } },
    park2: { bpm: 92, drums: DR.march, bass: "R...R.5.R...O...", arp: 1, pad: true, lead: "koto", leads: ["koto", "soft", "square"],
      chords: "Am F C G Am F G E",
      mel: "e6:2 a6:2 c7:4 b6:2 a6:2 e6:4 f6:2 a6:2 c7:4 a6:4 f6:4 g6:2 e6:2 c6:4 e6:4 g6:8 d6:2 g6:2 b6:4 a6:2 g6:2 d6:4 " +
        "e6:2 a6:2 c7:4 b6:2 a6:2 e6:4 f6:2 a6:2 f6:4 c6:4 a5:4 b5:2 d6:2 g6:4 d6:4 e6:4 g#6:4 b6:8",
      B: { chords: "Dm Dm Am Am F G E E",
        mel: "d6:2 f6:2 a6:4 f6:2 d6:2 a5:4 f6:4 e6:2 d6:2 a6:4 f6:4 e6:2 a6:2 c7:4 a6:2 e6:2 c6:4 a6:8 e6:8 " +
          "f6:2 a6:2 c7:4 a6:4 f6:4 g6:2 b6:2 d7:4 b6:4 g6:4 g#6:4 b6:4 e7:4 b6:4 e6:4 g#6:4 b6:8" },
      C: { chords: "F F C C Dm Dm E E" } },
    // a trail through the ferns, with drums from the hills
    park3: { bpm: 100, drums: DR.taiko, bass: "R..R....5...R...", arp: 2, pad: true, lead: "koto", leads: ["koto", "soft", "square"],
      chords: "Dm C Bb C Dm C Bb A",
      mel: "a5:4 d6:4 f6:4 e6:2 d6:2 e6:4 g6:4 c6:8 d6:2 f6:2 bb6:4 f6:2 d6:2 bb5:4 c6:4 e6:4 g6:8 " +
        "f6:2 e6:2 d6:4 a6:4 f6:4 g6:2 a6:2 g6:4 e6:4 c6:4 f6:2 g6:2 f6:4 d6:4 bb5:4 c#6:4 e6:4 a6:8",
      B: { chords: "F F C C Gm Gm A A",
        mel: "c6:4 f6:4 a6:4 f6:4 a6:2 g6:2 f6:2 g6:2 c6:8 e6:4 g6:4 c7:4 g6:4 g6:2 f6:2 e6:2 d6:2 e6:8 " +
          "d6:4 g6:4 bb6:4 g6:4 bb6:2 a6:2 g6:2 f6:2 d6:8 c#6:4 e6:4 a6:4 e6:4 e6:4 g6:4 a6:8" },
      C: { chords: "Bb Bb F F Gm Gm A A" } },
    // sunshine over the paddocks
    park4: { bpm: 104, drums: DR.bounce, bass: "R...5.O.R...5...", arp: 1, pad: true, lead: "square", leads: ["square", "soft", "koto"],
      chords: "F C Dm Bb F C Bb C7",
      mel: "f6:2 a6:2 c7:4 a6:4 f6:4 e6:2 g6:2 c7:4 g6:4 e6:4 d6:2 f6:2 a6:4 f6:2 e6:2 d6:4 bb5:4 d6:4 f6:8 " +
        "a6:2 g6:2 f6:4 c6:4 f6:4 g6:2 a6:2 g6:4 e6:4 c6:4 d6:2 f6:2 bb6:4 f6:2 d6:2 bb5:4 c6:4 e6:4 g6:4 bb6:4",
      B: { chords: "Bb Bb F F Gm Gm C C7",
        mel: "d6:4 f6:4 bb6:6 a6:2 bb6:2 a6:2 g6:2 f6:2 d6:8 c6:4 f6:4 a6:6 g6:2 a6:2 g6:2 f6:2 e6:2 c6:8 " +
          "g6:4 bb6:4 d7:6 c7:2 bb6:2 a6:2 g6:2 f6:2 d6:8 e6:4 g6:4 c7:4 g6:4 bb6:4 g6:4 e6:4 c6:4" },
      C: { chords: "Dm Dm Am Am Bb Bb C C" } },
    alarm: { bpm: 132, drums: DR.drive, bass: "R.R.R.R.O.O.R.R.", arp: 1, pad: false, lead: "saw", leads: ["saw", "square", "koto"],
      form: "A A B A2 s B2 A^",
      chords: "Dm Dm Bb C", mel: "d6:2 f6:2 a6:2 d7:2 a6:2 f6:2 d6:2 f6:2 a6:2 g6:2 f6:2 e6:2 d6:4 a5:4 bb6:2 a6:2 f6:2 d6:2 f6:4 bb6:4 e6:4 c6:4 g6:4 e6:4",
      B: { chords: "Gm Gm A A", mel: "g6:2 bb6:2 d7:2 bb6:2 g6:4 d6:4 bb6:2 a6:2 g6:2 f6:2 d6:8 e6:2 a6:2 c#7:2 a6:2 e6:4 c#6:4 e6:4 g6:4 a6:4 c#7:4" } },
    over: { bpm: 100, drums: DR.calm, bass: "R...5...R...5...", arp: 2, pad: true, lead: "soft",
      chords: "C G Am F C G F C", mel: "e6:4 g6:4 c7:8 b6:4 g6:4 d6:8 c6:4 e6:4 a6:8 f6:4 a6:4 c7:8 e7:4 d7:4 c7:4 g6:4 a6:4 f6:4 g6:8 e6:4 d6:4 c6:16" },
  });

  const ding = (t, f, v = 0.07, d = 0.35) => { osc(t, "sine", f, f, d, v); osc(t, "sine", f * 2.01, f * 2.01, d * 0.6, v * 0.35); };
  function roar(t, f0, len, vol) {
    noise(t, len, "lowpass", 900, 180, 3, vol, 0.4);
    noise(t, len * 0.9, "bandpass", f0 * 3, f0 * 1.5, 4, vol * 0.7, 0.4);
    osc(t, "sawtooth", f0, f0 * 0.55, len, vol * 0.35);
    osc(t + 0.02, "sawtooth", f0 * 1.03, f0 * 0.5, len, vol * 0.25);
  }
  Object.assign(A.SFX, {
    select: (t) => osc(t, "sine", 880, 1320, 0.06, 0.07),
    tool: (t) => { osc(t, "triangle", 600, 900, 0.05, 0.06); },
    build: (t) => { noise(t, 0.18, "lowpass", 900, 200, 1, 0.3); osc(t, "triangle", 160, 90, 0.16, 0.12); osc(t + 0.08, "square", 1400, 1400, 0.03, 0.03); },
    path: (t) => noise(t, 0.12, "bandpass", 2200, 1200, 1.5, 0.12),
    fence: (t) => { osc(t, "triangle", 320, 220, 0.08, 0.1); noise(t, 0.06, "bandpass", 1800, 900, 2, 0.1); },
    demolish: (t) => { noise(t, 0.45, "lowpass", 1500, 120, 1, 0.35); osc(t, "square", 110, 50, 0.3, 0.06); },
    deny: (t) => { osc(t, "square", 220, 160, 0.14, 0.05); osc(t + 0.09, "square", 180, 130, 0.14, 0.04); },
    coin: (t) => { ding(t, 1760, 0.025, 0.08); ding(t + 0.05, 2349, 0.022, 0.12); },
    cash: (t) => { ding(t, 1568, 0.05, 0.12); ding(t + 0.06, 2093, 0.05, 0.2); },
    plant: (t) => { noise(t, 0.15, "bandpass", 900, 500, 1.2, 0.12); ding(t + 0.05, 1320, 0.03, 0.15); },
    water: (t) => { noise(t, 0.35, "lowpass", 700, 250, 3, 0.2); osc(t, "sine", 500, 260, 0.2, 0.04); },
    hatch: (t) => { notes(t, [72, 76, 79, 84], "triangle", 0.07, 0.06, 0.25); roar(t + 0.3, 220, 0.35, 0.18); },
    roar: (t) => roar(t, 110, 1.1, 0.4),
    roarSmall: (t) => roar(t, 260, 0.45, 0.25),
    crash: (t) => { noise(t, 0.6, "lowpass", 2400, 150, 1, 0.45); osc(t, "square", 90, 40, 0.4, 0.08); noise(t + 0.05, 0.3, "highpass", 3000, 1500, 1, 0.12); },
    dart: (t) => { noise(t, 0.08, "highpass", 4000, 2000, 1, 0.25); osc(t + 0.02, "square", 900, 300, 0.05, 0.05); },
    sleep: (t) => notes(t, [76, 72, 67], "sine", 0.12, 0.05, 0.3),
    siren: (t) => { for (let i = 0; i < 4; i++) { osc(t + i * 0.36, "sawtooth", 620, 880, 0.18, 0.035, undefined, "lin"); osc(t + i * 0.36 + 0.18, "sawtooth", 880, 620, 0.18, 0.035, undefined, "lin"); } },
    scream: (t) => { osc(t, "sawtooth", 900, 1400, 0.25, 0.05); osc(t + 0.2, "sawtooth", 1300, 700, 0.3, 0.04); },
    month: (t) => notes(t, [72, 79, 84, 88], "triangle", 0.08, 0.06, 0.3),
    star: (t) => notes(t, [84, 88, 91, 96], "sine", 0.07, 0.07, 0.35),
    starDown: (t) => notes(t, [79, 75, 72], "triangle", 0.1, 0.05, 0.3),
    news: (t) => { ding(t, 988, 0.04, 0.15); ding(t + 0.08, 1319, 0.04, 0.2); },
    thunder: (t) => { noise(t, 0.25, "highpass", 2500, 800, 1, 0.35); noise(t + 0.05, 2.2, "lowpass", 900, 60, 2, 0.55, 0.6); noise(t + 0.4, 1.6, "lowpass", 400, 50, 2, 0.4, 0.5); },
    horn: (t) => { osc(t, "sawtooth", 147, 147, 0.7, 0.05); osc(t, "sawtooth", 185, 185, 0.7, 0.04); osc(t + 0.85, "sawtooth", 147, 147, 0.5, 0.04); osc(t + 0.85, "sawtooth", 185, 185, 0.5, 0.03); },
    menuMove: (t) => ding(t, 784, 0.04, 0.08),
    menuOk: (t) => { ding(t, 880, 0.05, 0.1); ding(t + 0.06, 1175, 0.05, 0.14); },
    menuBack: (t) => { ding(t, 1175, 0.05, 0.1); ding(t + 0.06, 880, 0.05, 0.14); },
    secret: (t) => notes(t, [72, 79, 84, 88, 91, 96, 100], "sine", 0.06, 0.07, 0.4),
    secretOff: (t) => notes(t, [84, 79, 72, 67], "sine", 0.07, 0.07, 0.3),
  });
  A.GAP.path = 0.05; A.GAP.fence = 0.05; A.GAP.plant = 0.05; A.GAP.roar = 2; A.GAP.roarSmall = 1; A.GAP.siren = 3; A.GAP.scream = 1; A.GAP.horn = 4; A.GAP.thunder = 1.5; A.GAP.coin = 0.35;
})(window.XA);
