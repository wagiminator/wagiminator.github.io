/* HELIX DIVER: the soundtrack, written for the three-voice SID synthesizer (sid.js).
   Voice 1: bass and drums in turn, voice 2: lead, voice 3: arpeggio chords. One row is a 16th note. */
"use strict";

(function (root) {
  /* ---------- Instruments ---------- */
  const INS = {
    bass: { wave: "p", a: 0, d: 6, s: 10, r: 4, pw: 0.3, pws: 0.006, pwMin: 0.2, pwMax: 0.55, flt: true, vol: 1.05 },
    bassS: { wave: "s", a: 0, d: 7, s: 8, r: 3, flt: true, vol: 0.9 },
    lead: { wave: "p", a: 1, d: 9, s: 11, r: 7, pw: 0.25, pws: 0.006, pwMin: 0.12, pwMax: 0.48, vib: 0.22, vibSpeed: 5.8, vibDelay: 12, vol: 0.78 },
    leadS: { wave: "s", a: 0, d: 9, s: 10, r: 7, vib: 0.2, vibSpeed: 6.2, vibDelay: 10, vol: 0.6, glide: 4 },
    leadT: { wave: "t", a: 2, d: 9, s: 11, r: 8, vib: 0.18, vibSpeed: 5, vibDelay: 14, vol: 1.0 },
    echo: { wave: "p", a: 1, d: 8, s: 6, r: 6, pw: 0.4, vib: 0.15, vibSpeed: 5.5, vibDelay: 8, vol: 0.32 },
    arp: { wave: "p", a: 0, d: 5, s: 7, r: 3, pw: 0.2, pws: 0.012, pwMin: 0.1, pwMax: 0.5, vol: 0.5 },
    arpS: { wave: "p", a: 0, d: 4, s: 6, r: 4, pw: 0.5, pws: 0.004, pwMin: 0.3, pwMax: 0.7, vol: 0.42, arpSpeed: 2 },
    arpT: { wave: "t", a: 2, d: 8, s: 9, r: 6, vol: 0.75 },
    stab: { wave: "s", a: 0, d: 4, s: 4, r: 3, vol: 0.45 },
    // from level 2 on: lower voices and much more arpeggio "bubbling"
    bub: { wave: "p", a: 0, d: 9, s: 9, r: 5, pw: 0.3, pws: 0.008, pwMin: 0.15, pwMax: 0.6, vol: 0.55, arpSpeed: 1 },
    bubF: { wave: "p", a: 0, d: 8, s: 8, r: 5, pw: 0.45, pws: 0.01, pwMin: 0.2, pwMax: 0.7, flt: true, vol: 0.7, arpSpeed: 1 },
    bassArp: { wave: "p", a: 0, d: 6, s: 10, r: 4, pw: 0.4, pws: 0.01, pwMin: 0.2, pwMax: 0.6, flt: true, vol: 1.0, arpSpeed: 1 },
    leadLo: { wave: "p", a: 1, d: 9, s: 11, r: 7, pw: 0.35, pws: 0.005, pwMin: 0.2, pwMax: 0.5, vib: 0.2, vibSpeed: 5.5, vibDelay: 12, vol: 0.9 },
    leadLoS: { wave: "s", a: 0, d: 9, s: 10, r: 7, vib: 0.18, vibSpeed: 6, vibDelay: 10, vol: 0.75, glide: 4 },
    kick: { a: 0, d: 7, s: 0, r: 4, hr: false, vol: 1.2, wt: [["p", 45, 0.5], ["t", 38], ["t", 33], ["t", 29], ["t", 26], ["t", 24], ["t", 22], ["t", 21, null, 1]] },
    snare: { a: 0, d: 8, s: 0, r: 6, hr: false, vol: 0.85, wt: [["n", 92], ["p", 55, 0.45], ["n", 88], ["n", 86], ["n", 84], ["n", 82], ["n", 80], ["n", 78, null, 1]] },
    hat: { a: 0, d: 3, s: 0, r: 2, hr: false, vol: 0.42, wt: [["n", 106], ["n", 104, null, 1]] },
    tom: { a: 0, d: 7, s: 0, r: 5, hr: false, vol: 1.0, wt: [["t", 52], ["t", 49], ["t", 47], ["t", 45], ["t", 43], ["t", 42, null, 1]] },
  };
  const DRUMS = { K: "kick", S: "snare", H: "hat", T: "tom" };

  /* ---------- Pattern helpers ---------- */
  // root of a chord name in lower case with sharps (A#m -> a#)
  const rootOf = (ch) => { const m = /^([A-G]#?)/.exec(ch); return m[1].toLowerCase(); };
  // octave bass with drums in between (one bar)
  const drive = (r) => `K:1 ${r}2:1 ${r}3:1 ${r}2:1 S:1 ${r}2:1 ${r}3:1 ${r}2:1 K:1 ${r}2:1 K:1 ${r}3:1 S:1 ${r}2:1 ${r}3:1 H:1`;
  const drive2 = (r) => `K:1 ${r}2:1 ${r}3:1 ${r}2:1 S:1 ${r}2:1 H:1 ${r}3:1 K:1 ${r}2:1 ${r}3:1 ${r}2:1 S:1 ${r}3:1 S:1 S:1`;
  const fill = (r) => `K:1 ${r}2:1 ${r}3:1 ${r}2:1 S:1 ${r}2:1 ${r}3:1 ${r}2:1 T:1 T:1 S:1 T:1 S:1 S:1 T:1 S:1`;
  const pulse = (r) => `K:2 ${r}2:2 ${r}2:2 ${r}3:2 K:2 ${r}2:2 ${r}3:2 ${r}2:2`;
  const half = (r) => `K:1 ${r}2:3 ${r}2:2 ${r}3:2 S:1 ${r}2:3 ${r}2:2 ${r}3:2`;
  const walk = (a, b, c, d) => `K:1 ${a}:3 H:1 ${b}:3 S:1 ${c}:3 H:1 ${d}:3`;
  const bars = (fn, chords) => chords.split(" ").map((c) => fn(rootOf(c))).join(" ");
  // arpeggio chords: tresillo rhythm, steady, or held
  const tres = (ch) => `${ch}:3 ${ch}:3 ${ch}:2 ${ch}:3 ${ch}:3 ${ch}:2`;
  const steady = (ch) => `${ch}:4 ${ch}:4 ${ch}:4 ${ch}:4`;
  const held = (ch) => `${ch}:16`;
  const chords = (fn, list, oct = 4) => list.split(" ").map((c) => fn(c + oct)).join(" ");
  // the chord's root as a chord token ("F#m" -> "F#")
  const R = (c) => /^[A-G]#?/.exec(c)[0];
  // bubbling bass: octave arpeggios on the root, drums in between
  const arpbass = (c) => `K:1 ${R(c)}5+1:3 S:1 ${R(c)}5+1:3 K:1 ${R(c)}5+1:1 K:1 ${R(c)}5+1:2 S:1 ${R(c)}5+1:2`;
  const arpbass2 = (c) => `K:1 ${R(c)}5+1:2 H:1 ${R(c)}5+1:1 S:1 ${R(c)}5+1:1 K:1 ${R(c)}5+1:1 K:1 ${R(c)}5+1:1 S:1 ${R(c)}5+1:2 S:1 S:1`;
  const bb = (fn, list) => list.split(" ").map(fn).join(" ");
  const heart = () => "K:1 r:1 T:1 r:13";

  /* ---------- Level 1: Bloodstream (E minor, 150 bpm) ---------- */
  const L1A = "Em C D Bm Em C Am B7", L1B = "C D Em Em C D B B", L1D = "Am Am Em Em Am Am B B";
  const level1 = {
    speed: 5, filter: { cut: 0.42, res: 0.55, mode: "lp" }, start: ["bass", "lead", "arp"], drums: DRUMS, ins: INS,
    pat: {
      iBass: bars(drive, "Em Em Em Em").replace(/K:1 e2:1 K:1 e3:1 S:1 e2:1 e3:1 H:1$/, "T:1 T:1 S:1 T:1 S:1 S:1 S:1 S:1"),
      iLead: "r:48 @echo e5:2 g5:2 b5:2 e6:2 g6:2 b6:2 e6:2 b5:2",
      iArp: "!c0.12 !s0.004 " + chords(tres, "Em Em Em Em"),
      aBass: bars(drive, L1A), aBass2: bars(drive, "Em C D Bm Em C Am") + " " + fill("b"),
      bBass: bars(drive2, L1B), dBass: bars(half, L1D),
      aArp: "!c0.42 !s0 " + chords(tres, L1A), bArp: chords(steady, L1B), dArp: "!c0.08 !s0.0016 " + chords(steady, L1D, 5),
      aLead: "@lead e5:3 g5:3 b5:2 a5:2 g5:2 f#5:2 g5:2 e5:6 d5:2 c5:4 b4:2 c5:2 d5:3 f#5:3 a5:2 d6:4 c6:2 a5:2 b5:8 a5:2 f#5:2 d5:4 " +
        "e5:3 g5:3 b5:2 e6:4 d6:2 b5:2 c6:6 b5:2 g5:4 e5:4 a5:3 c6:3 e6:2 d6:2 c6:2 b5:2 a5:2 b5:6 ~d#6:2 f#6:4 d#6:2 b5:2",
      aLead2: "@lead e6:3 d6:3 b5:2 g5:2 a5:2 b5:2 g5:2 c6:6 b5:2 g5:4 e5:2 g5:2 a5:3 d6:3 f#6:2 e6:4 d6:2 c6:2 d6:8 c6:2 b5:2 a5:2 f#5:2 " +
        "g5:3 b5:3 e6:2 g6:4 f#6:2 e6:2 e6:6 d6:2 c6:4 b5:2 a5:2 c6:3 e6:3 a6:2 g6:2 e6:2 c6:2 a5:2 b5:8 d#6:4 f#6:4",
      bLead: "@leadS g5:2 g5:1 r:1 g5:2 a5:2 b5:4 c6:4 a5:2 a5:1 r:1 a5:2 b5:2 c6:4 d6:4 e6:8 d6:4 b5:4 e6:4 g6:4 f#6:4 e6:2 d6:2 " +
        "c6:2 c6:1 r:1 c6:2 b5:2 a5:4 g5:4 f#5:2 g5:2 a5:4 d6:4 c6:2 a5:2 b5:8 a5:4 f#5:4 d#6:4 f#6:4 b6:8",
      dLead: "@leadT a4:4 c5:4 e5:8 d5:4 c5:4 a4:8 b4:4 e5:4 g5:8 f#5:4 e5:4 b4:8 a5:4 c6:4 e6:8 d6:4 c6:4 a5:8 b5:16 b5:4 c6:2 b5:2 a5:2 g5:2 f#5:2 d#5:2",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["aBass aBass2 bBass dBass aBass aBass2 bBass", "aLead aLead2 bLead dLead aLead aLead2 bLead", "aArp aArp bArp dArp aArp aArp bArp"],
  };

  /* ---------- Title: heroic theme (D minor, 125 bpm) ---------- */
  const TA = "Dm A#  C  Am Dm A#  Gm A".replace(/\s+/g, " "), TB = "F C Gm Dm A# F A A";
  const title = {
    speed: 6, filter: { cut: 0.05, res: 0.7, mode: "lp" }, start: ["bass", "lead", "arpS"], drums: DRUMS, ins: INS,
    pat: {
      iBass: "@bassS d2:16 d2:16 d2:16 d2:8 a1:8",
      iLead: "r:32 @echo a4:4 d5:4 f5:4 a5:4 g5:4 f5:4 e5:4 c#5:4",
      iArp: "!c0.05 !s0.003 " + chords(held, "Dm Dm A# A"),
      aBass: "@bass " + bars(half, TA), bBass: bars(drive, TB),
      aArp: "!c0.4 !s0 " + chords(tres, TA), bArp: chords(steady, TB),
      aLead: "@lead d5:6 a4:2 d5:2 e5:2 f5:4 f5:6 e5:2 d5:4 c5:2 d5:2 e5:6 c5:2 g5:4 f5:2 e5:2 a5:12 g5:2 e5:2 " +
        "d6:6 c6:2 a5:4 f5:2 a5:2 a#5:6 a5:2 f5:4 d5:2 f5:2 g5:4 a#5:4 d6:4 c6:2 a#5:2 a5:8 c#6:4 e6:4",
      bLead: "@leadS c6:4 a5:2 c6:2 f6:6 e6:2 e6:4 c6:2 g5:2 e6:6 d6:2 d6:4 a#5:2 g5:2 d6:4 c6:2 a#5:2 a5:12 r:4 " +
        "a#5:4 d6:2 f6:2 f6:4 e6:2 d6:2 c6:4 a5:2 f5:2 a5:4 c6:4 c#6:4 e6:4 a6:8 g6:2 f6:2 e6:2 c#6:2 a5:8",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["aBass bBass", "aLead bLead", "aArp bArp"],
  };

  /* ---------- Supply capsule (shop): relaxed (G major, 107 bpm) ---------- */
  const shop = {
    speed: 7, filter: { cut: 0.5, res: 0.4, mode: "lp" }, start: ["bassS", "leadT", "arpS"], drums: DRUMS, ins: INS,
    pat: {
      bass: walk("g2", "b2", "d3", "f#3") + " " + walk("e2", "g2", "b2", "d3") + " " + walk("a2", "c3", "e3", "g3") + " " + walk("d2", "f#2", "a2", "c3"),
      arp: chords(steady, "Gmaj7 Em7 Am7 D7"),
      leadA: "b4:2 d5:2 f#5:4 e5:2 d5:2 b4:4 g4:2 b4:2 d5:4 e5:6 r:2 c5:2 e5:2 g5:4 f#5:2 e5:2 c5:4 a4:4 c5:2 d5:2 f#5:6 r:2",
      leadB: "b5:4 a5:2 g5:2 f#5:4 d5:4 e5:4 g5:2 b5:2 a5:6 r:2 c6:4 b5:2 a5:2 g5:4 e5:4 f#5:2 e5:2 d5:2 c5:2 a4:8",
    },
    ch: ["bass bass bass bass", "leadA leadB leadA leadB", "arp arp arp arp"],
  };

  /* ---------- Boss: menace (C minor, 150 bpm) ---------- */
  const BX = "Cm Cm G# G Cm Cm C# G";
  const boss = {
    speed: 5, filter: { cut: 0.3, res: 0.75, mode: "lp" }, start: ["bass", "leadS", "arp"], drums: DRUMS, ins: INS,
    pat: {
      iBass: "K:1 c2:1 c2:1 c2:1 K:1 c2:1 c2:1 c2:1 K:1 c2:1 c2:1 c2:1 K:1 c2:1 c2:1 c2:1 T:2 T:2 T:2 T:2 S:1 S:1 S:1 S:1 S:1 S:1 S:1 S:1",
      iLead: "r:16 @echo g4:2 g#4:2 g4:2 g#4:2 g4:2 g#4:2 b4:2 d5:2",
      iArp: "!c0.1 !s0.01 " + chords(held, "Cm G"),
      bass: bars(drive2, BX), arp: "!c0.3 !s0 " + chords(tres, BX),
      lead: "@leadS c5:2 c5:1 r:1 d#5:2 c5:2 g5:4 f#5:2 g5:2 c6:2 a#5:2 g5:2 d#5:2 f5:4 d5:4 c5:2 d#5:2 g#5:4 g5:2 f5:2 d#5:4 d5:4 f5:4 g5:2 b5:2 d6:4 " +
        "c6:4 g5:2 d#5:2 c6:4 d6:2 d#6:2 f6:4 d#6:2 d6:2 c6:4 g5:4 c#6:4 f6:4 g#6:4 f6:2 c#6:2 g6:8 f6:2 d#6:2 d6:2 b5:2",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["bass", "lead", "arp"],
  };

  /* ---------- Level 2: The Heart (F# minor, 150 bpm) ---------- */
  const L2A = "F#m D E C#m F#m D Bm C#7", L2B = "D E F#m F#m D E C# C#", L2C = "Bm Bm F#m F#m Bm Bm C# C#7";
  const l2a = "f#4:3 a4:3 c#5:2 b4:2 a4:2 g#4:2 a4:2 f#4:6 e4:2 d4:4 c#4:2 d4:2 e4:3 g#4:3 b4:2 e5:4 d5:2 b4:2 c#5:8 b4:2 g#4:2 e4:4 ";
  const l2b = "f#4:3 a4:3 c#5:2 f#5:4 e5:2 c#5:2 d5:6 c#5:2 a4:4 f#4:2 a4:2 b4:3 d5:3 f#5:2 e5:2 d5:2 c#5:2 b4:2 c#5:6 ~f5:2 g#5:4 f5:2 c#5:2";
  const level2 = {
    speed: 5, filter: { cut: 0.35, res: 0.6, mode: "lp" }, start: ["bassArp", "lead", "arp"], drums: DRUMS, ins: INS,
    pat: {
      iBass: "@bassArp " + [1, 2, 3, 4].map(heart).join(" "),
      iLead: "r:32 @bub F#m+3:16 C#7+3:16",
      iArp: "!c0.08 !s0.004 @arpT f#3:16 e3:16 d3:16 c#3:16",
      aBass: "@bassArp !c0.35 !s0 " + bb(arpbass, L2A), bBass: "@bass " + bars(drive2, L2B), cBass: "@bass " + bars(half, L2C),
      aArp: "@arp " + chords(tres, L2A, "+3"), bArp: "@arp " + chords(steady, L2B, "+3"),
      cArp: "@leadT b3:4 d4:4 f#4:4 b4:4 a4:8 f#4:8 c#4:4 f#4:4 a4:4 c#5:4 b4:8 a4:8 b4:4 d5:4 f#5:4 d5:4 e5:8 d5:8 f5:4 g#5:4 c#5:8 f5:16",
      aLead: "@lead " + l2a + l2b,
      aLead2: "@bub F#m+3:8 F#m+3:4 A+3:4 D+3:8 D+3:4 E+3:4 E+3:16 C#m+3:16 @lead " + l2b,
      bLead: "@leadLoS a4:4 f#4:2 a4:2 d5:4 c#5:2 a4:2 b4:4 g#4:2 b4:2 e5:4 d5:2 b4:2 c#5:8 a4:4 f#4:4 c#5:2 d5:2 c#5:2 a4:2 f#4:8 " +
        "d5:4 e5:2 f#5:2 a5:4 f#5:2 d5:2 e5:4 f#5:2 g#5:2 b5:4 g#5:2 e5:2 f5:8 g#5:4 f5:4 c#5:4 f5:4 g#5:4 c#6:4",
      cLead: "@bubF !c0.15 !s0.0012 Bm+3:16 Bm+3:16 F#m+3:16 F#m+3:16 Bm+4:16 Bm+4:16 C#+3:16 C#7+3:16",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["aBass aBass bBass cBass aBass aBass bBass", "aLead aLead2 bLead cLead aLead aLead2 bLead", "aArp aArp bArp cArp aArp aArp bArp"],
  };

  /* ---------- Level 3: The Lungs (D dorian, 125 bpm) ---------- */
  const L3A = "Dm7 G Dm7 G Am7 Em7 F G", L3B = "F C Am Em F G Am7 A", L3C = "Dm Dm C C A# A# A A7";
  const l3a1 = "d4:4 f4:2 a4:2 c5:6 a4:2 b4:4 a4:2 g4:2 d4:8 f4:4 a4:2 c5:2 e5:6 d5:2 b4:8 g4:4 b4:4 ";
  const l3a2 = "c5:4 e5:4 g5:4 e5:4 d5:6 b4:2 g4:4 e4:4 f4:4 a4:4 c5:4 f5:4 d5:8 b4:4 g4:4";
  const level3 = {
    speed: 6, filter: { cut: 0.3, res: 0.65, mode: "lp" }, start: ["bass", "leadLo", "bub"], drums: DRUMS, ins: INS,
    pat: {
      // breathing in and out: a filter that opens and closes over held, bubbling chords
      iBass: "@bassS d2:16 c2:16 a#1:16 a1:16",
      iLead: "@bubF !c0.05 !s0.004 Dm7+3:32 !s-0.004 C+3:32",
      iArp: "@arpT r:32 a3:16 c#4:16",
      aBass: "@bass " + bars(half, L3A), bBass: "@bassArp !c0.3 !s0 " + bb(arpbass2, L3B), cBass: "@bass " + bars(pulse, L3C),
      aArp: "@bub " + chords(steady, L3A, "+3"), bArp: "@bub " + chords(tres, L3B, "+3"),
      cArp: "@leadT d4:4 f4:4 a4:8 g4:4 f4:4 e4:8 e4:4 g4:4 c5:8 d5:4 c5:4 g4:8 f4:4 a#4:4 d5:8 f5:4 d5:4 a#4:8 a4:4 c#5:4 e5:8 a5:16",
      aLead: "@leadLo " + l3a1 + l3a2,
      aLead2: "@bubF !c0.12 !s0.002 Dm7+3:16 G+3:16 Dm7+3:16 G+3:16 @leadLo " + l3a2,
      bLead: "@leadT a4:6 c5:2 f5:8 e5:6 d5:2 c5:4 g4:4 a4:4 c5:4 e5:4 a5:4 g5:8 e5:4 b4:4 a4:4 c5:2 f5:2 a5:8 g5:4 f5:2 e5:2 d5:8 c5:4 e5:4 a4:8 c#5:8 e5:4 a5:4",
      cLead: "@bubF !c0.1 !s0.0015 Dm+3:16 Dm+3:16 C+3:16 C+3:16 A#+3:16 A#+3:16 A+3:16 A7+3:16",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["aBass bBass aBass cBass aBass bBass", "aLead bLead aLead2 cLead aLead bLead", "aArp bArp aArp cArp aArp bArp"],
  };

  /* ---------- Level 4: The Liver (G minor, 150 bpm) ---------- */
  const L4A = "Gm Gm D# D# Cm Cm D D7", L4B = "Gm F D# D Gm F D# D", L4C = "Cm Cm Gm Gm D# D# D D7";
  const l4a1 = "g4:3 a#4:3 d5:2 g5:4 f5:2 d5:2 d#5:2 d5:2 a#4:4 g4:8 d#4:3 g4:3 a#4:2 d#5:4 d5:2 a#4:2 d5:6 a#4:2 g4:4 d#4:4 ";
  const l4a2 = "c4:3 d#4:3 g4:2 c5:4 a#4:2 g4:2 g4:6 f4:2 d#4:4 c4:4 d4:3 f#4:3 a4:2 d5:4 c5:2 a4:2 f#4:6 a4:2 c5:4 d5:4";
  const level4 = {
    speed: 5, filter: { cut: 0.28, res: 0.7, mode: "lp" }, start: ["bassArp", "lead", "arp"], drums: DRUMS, ins: INS,
    pat: {
      iBass: "@bassArp K:1 G5+1:3 K:1 G5+1:3 K:1 G5+1:3 S:1 G5+1:3 K:1 G5+1:3 K:1 G5+1:3 K:1 D5+1:3 S:1 S:1 S:1 S:1 " +
        "K:1 G5+1:3 K:1 G5+1:3 K:1 G5+1:3 S:1 G5+1:3 T:2 T:2 T:2 T:2 S:1 S:1 S:1 S:1 S:1 S:1 S:1 S:1",
      iLead: "r:32 @bub Gm+3:16 D7+3:16",
      iArp: "!c0.1 !s0.005 @arp " + chords(held, "Gm Gm D# D", "+3"),
      aBass: "@bassArp !c0.3 !s0 " + bb(arpbass, L4A), bBass: "@bass " + bars(drive, L4B), cBass: "@bassArp " + bb(arpbass2, L4C),
      aArp: "@arp " + chords(tres, L4A, "+3"), bArp: "@bub " + chords(steady, L4B, "+3"),
      cArp: "@leadT c4:4 d#4:4 g4:8 g#4:4 g4:4 d#4:8 d4:4 g4:4 a#4:8 d5:4 a#4:4 g4:8 d#4:4 g4:4 a#4:8 c5:4 a#4:4 g4:8 a4:4 c5:4 d5:8 f#5:16",
      aLead: "@lead " + l4a1 + l4a2,
      aLead2: "@bubF !c0.18 !s0.002 Gm+3:16 Gm+3:16 D#+3:16 D#+3:16 @lead " + l4a2,
      bLead: "@leadLoS a#4:2 a#4:1 r:1 a#4:2 a4:2 g4:4 d5:4 a4:2 a4:1 r:1 a4:2 g4:2 f4:4 c5:4 g4:4 a#4:4 d#5:8 f#5:8 d5:4 a4:4 " +
        "g5:4 f5:2 d5:2 a#4:4 g4:4 f5:4 d#5:2 c5:2 a4:4 f4:4 d#5:4 d5:2 c5:2 a#4:4 g4:4 a4:4 c5:4 d5:4 f#5:4",
      cLead: "@bubF !c0.12 !s0.0015 Cm+3:16 Cm+3:16 Gm+3:16 Gm+3:16 D#+3:16 D#+3:16 D+3:16 D7+3:16",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["aBass aBass bBass cBass aBass bBass", "aLead aLead2 bLead cLead aLead bLead", "aArp aArp bArp cArp aArp bArp"],
  };

  /* ---------- Boss 2: lower and darker (A minor, 150 bpm) ---------- */
  const B2 = "Am Am F E Am Am D# E";
  const boss2 = {
    speed: 5, filter: { cut: 0.25, res: 0.75, mode: "lp" }, start: ["bassArp", "leadLoS", "bub"], drums: DRUMS, ins: INS,
    pat: {
      iBass: "@bassArp K:1 A5+1:3 K:1 A5+1:3 K:1 A5+1:3 K:1 A5+1:3 T:2 T:2 T:2 T:2 S:1 S:1 S:1 S:1 S:1 S:1 S:1 S:1",
      iLead: "r:16 @echo e4:2 f4:2 e4:2 f4:2 e4:2 f4:2 g#4:2 b4:2",
      iArp: "!c0.08 !s0.01 @bub " + chords(held, "Am E", "+3"),
      bass: "@bassArp !c0.25 !s0 " + bb(arpbass2, B2), arp: "@bub " + chords(tres, B2, "+3"),
      lead: "@leadLoS a3:2 a3:1 r:1 c4:2 a3:2 e4:4 d#4:2 e4:2 a4:2 g4:2 e4:2 c4:2 d4:4 b3:4 a3:2 c4:2 f4:4 e4:2 d4:2 c4:4 b3:4 d4:4 e4:2 g#4:2 b4:4 " +
        "a4:4 e4:2 c4:2 a4:4 b4:2 c5:2 d5:4 c5:2 b4:2 a4:4 e4:4 d#4:4 f#4:4 a4:4 d#5:4 e5:8 d5:2 c5:2 b4:2 g#4:2",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["bass", "lead", "arp"],
  };

  // a stage tune from its three chord sections, two halves of the A melody, the B melody and the breakdown
  function stage(o) {
    return {
      speed: o.speed, filter: o.filter, start: ["bassArp", "lead", "arp"], drums: DRUMS, ins: INS,
      pat: {
        iBass: o.iBass, iLead: o.iLead, iArp: o.iArp,
        aBass: o.aBass, bBass: o.bBass, cBass: o.cBass,
        aArp: "@arp " + chords(tres, o.A, "+3"), bArp: "@bub " + chords(steady, o.B, "+3"), cArp: "@leadT " + o.cMel,
        aLead: `@${o.leadA} ` + o.a1 + o.a2, aLead2: "@bubF !c0.14 !s0.0018 " + chords(held, o.A.split(" ").slice(0, 4).join(" "), "+3") + ` @${o.leadA} ` + o.a2,
        bLead: `@${o.leadB} ` + o.b, cLead: "@bubF !c0.1 !s0.0015 " + chords(held, o.C, "+3"),
      },
      intro: ["iBass", "iLead", "iArp"],
      ch: ["aBass bBass aBass cBass aBass bBass", "aLead bLead aLead2 cLead aLead bLead", "aArp bArp aArp cArp aArp bArp"],
    };
  }
  const introBass = (c, d) => `@bassArp K:1 ${c}5+1:3 K:1 ${c}5+1:3 K:1 ${c}5+1:3 S:1 ${c}5+1:3 K:1 ${c}5+1:3 K:1 ${c}5+1:3 K:1 ${d}5+1:3 S:1 S:1 S:1 S:1 ` +
    `K:1 ${c}5+1:3 K:1 ${c}5+1:3 K:1 ${c}5+1:3 S:1 ${c}5+1:3 T:2 T:2 T:2 T:2 S:1 S:1 S:1 S:1 S:1 S:1 S:1 S:1`;

  /* ---------- Level 5: The Gut (B minor, 125 bpm, a groove) ---------- */
  const L5A = "Bm Bm G A Bm Bm Em F#", L5B = "G A F#m Bm G A F# F#7", L5C = "Em Em Bm Bm G G F# F#7";
  const level5 = stage({
    speed: 6, filter: { cut: 0.32, res: 0.62, mode: "lp" }, A: L5A, B: L5B, C: L5C, leadA: "leadLo", leadB: "leadT",
    iBass: "@bassS b1:16 b1:16 g1:16 f#1:16", iLead: "r:32 @bub Bm+3:16 F#+3:16", iArp: "!c0.06 !s0.004 @arpT r:32 d4:16 c#4:16",
    aBass: "@bassArp !c0.32 !s0 " + bb(arpbass2, L5A), bBass: "@bass " + bars(half, L5B), cBass: "@bassArp " + bb(arpbass, L5C),
    a1: "b3:2 d4:2 f#4:2 b4:4 a4:2 f#4:2 d4:2 e4:2 f#4:2 d4:4 b3:8 g4:3 b4:3 d5:2 b4:4 g4:2 d4:2 a4:3 c#5:3 e5:2 c#5:4 a4:4 ",
    a2: "b4:2 b4:1 r:1 a4:2 b4:2 d5:4 c#5:2 b4:2 f#4:6 d4:2 b3:8 e4:3 g4:3 b4:2 e5:4 d5:2 b4:2 a#4:6 c#5:2 f#5:4 e5:2 c#5:2",
    b: "d5:6 b4:2 g4:8 e5:6 c#5:2 a4:8 c#5:4 a4:4 f#4:8 d5:4 c#5:2 b4:2 f#4:8 b4:4 d5:4 g5:8 a5:4 g5:2 f#5:2 e5:8 f#5:8 e5:4 c#5:4 a#4:4 c#5:4 e5:4 f#5:4",
    cMel: "e4:4 g4:4 b4:8 a4:4 g4:4 e4:8 f#4:4 b4:4 d5:8 c#5:4 b4:4 f#4:8 g4:4 b4:4 d5:8 e5:4 d5:4 b4:8 a#4:4 c#5:4 f#5:8 e5:16",
  });

  /* ---------- Level 6: The Lymph Node (C minor, 150 bpm, tense) ---------- */
  const L6A = "Cm G# A# G Cm G# F G", L6B = "G# A# Cm Cm G# A# G G7", L6C = "Fm Fm Cm Cm G# G# G G7";
  const level6 = stage({
    speed: 5, filter: { cut: 0.3, res: 0.68, mode: "lp" }, A: L6A, B: L6B, C: L6C, leadA: "lead", leadB: "leadLoS",
    iBass: introBass("C", "G"), iLead: "r:32 @bub Cm+3:16 G7+3:16", iArp: "!c0.08 !s0.005 @arp " + chords(held, "Cm Cm G# G", "+3"),
    aBass: "@bassArp !c0.3 !s0 " + bb(arpbass, L6A), bBass: "@bass " + bars(drive2, L6B), cBass: "@bassArp " + bb(arpbass2, L6C),
    a1: "c4:3 d#4:3 g4:2 c5:4 a#4:2 g4:2 g#4:6 g4:2 d#4:4 c4:4 a#3:3 d4:3 f4:2 a#4:4 a4:2 f4:2 g4:6 f4:2 d4:4 b3:4 ",
    a2: "c5:3 a#4:3 g4:2 d#4:4 f4:2 g4:2 g#4:4 c5:4 d#5:8 f4:3 a4:3 c5:2 f5:4 d#5:2 c5:2 b4:6 d5:2 g4:8",
    b: "c5:4 g#4:2 c5:2 d#5:8 d5:4 a#4:2 d5:2 f5:8 d#5:6 d5:2 c5:8 g4:4 a#4:4 c5:8 c5:2 d#5:2 g#5:4 g5:4 d#5:4 d5:2 f5:2 a#5:4 a5:4 f5:4 g5:8 f5:4 d5:4 b4:4 d5:4 f5:4 g5:4",
    cMel: "f4:4 g#4:4 c5:8 a#4:4 g#4:4 f4:8 g4:4 c5:4 d#5:8 d5:4 c5:4 g4:8 g#4:4 c5:4 d#5:8 f5:4 d#5:4 c5:8 b4:4 d5:4 g5:8 f5:16",
  });

  /* ---------- Level 7: The Marrow (D minor, 150 bpm, the forge) ---------- */
  const L7A = "Dm Dm A# A# Gm Gm A A7", L7B = "Dm C A# A Dm C A# A", L7C = "Gm Gm Dm Dm A# A# A A7";
  const level7 = stage({
    speed: 5, filter: { cut: 0.26, res: 0.72, mode: "lp" }, A: L7A, B: L7B, C: L7C, leadA: "lead", leadB: "leadLoS",
    iBass: introBass("D", "A"), iLead: "r:32 @bub Dm+3:16 A7+3:16", iArp: "!c0.08 !s0.005 @arp " + chords(held, "Dm Dm A# A", "+3"),
    aBass: "@bass " + bars(drive, L7A), bBass: "@bassArp !c0.28 !s0 " + bb(arpbass2, L7B), cBass: "@bassArp " + bb(arpbass, L7C),
    a1: "d4:2 d4:1 r:1 f4:2 d4:2 a4:4 g4:2 f4:2 e4:2 f4:2 d4:4 a3:8 a#3:2 a#3:1 r:1 d4:2 a#3:2 f4:4 d4:2 f4:2 a#4:6 a4:2 f4:8 ",
    a2: "g4:3 a#4:3 d5:2 g5:4 f5:2 d5:2 a#4:6 a4:2 g4:4 d4:4 a4:3 c#5:3 e5:2 a5:4 g5:2 e5:2 c#5:6 e5:2 g5:4 e5:4",
    b: "a4:4 f4:2 a4:2 d5:8 g4:4 e4:2 g4:2 c5:8 f4:4 d4:2 f4:2 a#4:8 a4:4 c#5:4 e5:8 d5:4 e5:2 f5:2 a5:8 g5:4 f5:2 e5:2 c5:8 d5:4 c5:2 a#4:2 f4:8 e5:4 c#5:4 a4:8",
    cMel: "g3:4 a#3:4 d4:8 c4:4 a#3:4 g3:8 a3:4 d4:4 f4:8 e4:4 d4:4 a3:8 a#3:4 d4:4 f4:8 g4:4 f4:4 d4:8 c#4:4 e4:4 a4:8 g4:16",
  });

  /* ---------- Level 8: The Brain (F minor, 150 bpm, epic) ---------- */
  const L8A = "Fm C# D# Cm Fm C# A# C", L8B = "C# D# Fm Fm C# D# C C", L8C = "A#m A#m Fm Fm C# C# C C7";
  const level8 = stage({
    speed: 5, filter: { cut: 0.3, res: 0.7, mode: "lp" }, A: L8A, B: L8B, C: L8C, leadA: "lead", leadB: "leadLoS",
    iBass: introBass("F", "C"), iLead: "r:32 @bub Fm+3:16 C7+3:16", iArp: "!c0.06 !s0.006 @arp " + chords(held, "Fm Fm C# C", "+3"),
    aBass: "@bassArp !c0.3 !s0 " + bb(arpbass, L8A), bBass: "@bass " + bars(drive2, L8B), cBass: "@bassArp " + bb(arpbass2, L8C),
    a1: "f4:3 g#4:3 c5:2 f5:4 d#5:2 c5:2 c#5:6 c5:2 g#4:4 f4:4 d#4:3 g4:3 a#4:2 d#5:4 c#5:2 a#4:2 c5:6 a#4:2 g4:4 d#4:4 ",
    a2: "f4:3 g#4:3 c5:2 f5:4 g5:2 g#5:2 f5:6 d#5:2 c#5:4 g#4:4 a#4:3 d5:3 f5:2 a#5:4 g#5:2 f5:2 e5:6 g5:2 c5:8",
    b: "f4:4 g#4:4 c#5:8 g4:4 a#4:4 d#5:8 g#4:4 c5:4 f5:8 g5:4 f5:2 d#5:2 c5:8 c#5:2 f5:2 g#5:4 f5:4 c#5:4 d#5:2 g5:2 a#5:4 g5:4 d#5:4 e5:8 g5:4 e5:4 c5:4 e5:4 g5:4 a#5:4",
    cMel: "a#3:4 c#4:4 f4:8 d#4:4 c#4:4 a#3:8 c4:4 f4:4 g#4:8 g4:4 f4:4 c4:8 c#4:4 f4:4 g#4:8 a#4:4 g#4:4 f4:8 e4:4 g4:4 c5:8 a#4:16",
  });

  /* ---------- Boss 3: Patch Zero (E minor, 187 bpm) ---------- */
  const B3A = "Em Em C D Em Em F# B", B3B = "C D Em Em C D B B";
  const boss3 = {
    speed: 4, filter: { cut: 0.24, res: 0.78, mode: "lp" }, start: ["bassArp", "leadLoS", "bub"], drums: DRUMS, ins: INS,
    pat: {
      iBass: introBass("E", "B"), iLead: "r:32 @echo e4:2 f4:2 e4:2 f4:2 e4:2 f4:2 b4:2 d#5:2 e5:16", iArp: "!c0.06 !s0.01 @bub " + chords(held, "Em Em C B", "+3"),
      aBass: "@bassArp !c0.24 !s0 " + bb(arpbass2, B3A), bBass: "@bassArp " + bb(arpbass, B3B),
      aArp: "@bub " + chords(tres, B3A, "+3"), bArp: "@arp " + chords(steady, B3B, "+3"),
      aLead: "@leadLoS e3:2 e3:1 r:1 g3:2 e3:2 b3:4 a#3:2 b3:2 e4:2 d4:2 b3:2 g3:2 a3:4 f#3:4 e3:2 g3:2 c4:4 b3:2 a3:2 g3:4 f#3:4 a3:4 d4:2 f#4:2 a4:4 " +
        "e4:4 b3:2 g3:2 e4:4 f#4:2 g4:2 b4:4 a4:2 g4:2 e4:4 b3:4 f#4:4 a#4:4 c#5:4 f#5:4 d#5:8 c#5:2 b4:2 a#4:2 f#4:2",
      bLead: "@lead c4:4 e4:4 g4:8 d4:4 f#4:4 a4:8 b4:8 g4:4 e4:4 e4:2 f#4:2 g4:2 b4:2 e5:8 c5:4 b4:2 a4:2 g4:4 e4:4 d5:4 c5:2 b4:2 a4:4 f#4:4 d#4:4 f#4:4 b4:8 b4:4 a4:4 f#4:4 d#4:4",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["aBass bBass", "aLead bLead", "aArp bArp"],
  };

  /* ---------- The ending (C major, 107 bpm): warm and wide ---------- */
  const EA = "C G Am F C G F G", EB = "Am F C G Am F G G", EC = "F G Em Am F G C C";
  const ending = {
    speed: 7, filter: { cut: 0.4, res: 0.5, mode: "lp" }, start: ["bassS", "leadT", "arpS"], drums: DRUMS, ins: INS,
    pat: {
      iBass: "@bassS c2:16 a1:16 f1:16 g1:16", iLead: "r:16 @bubF !c0.05 !s0.003 C+3:16 Am+3:16 G+3:16", iArp: "@arpT r:32 e4:16 d4:16",
      aBass: "@bassS " + bars(half, EA), bBass: "@bassArp !c0.4 !s0 " + bb(arpbass2, EB), cBass: "@bass " + bars(pulse, EC),
      aArp: "@arpS " + chords(steady, EA, "+3"), bArp: "@bub " + chords(tres, EB, "+3"),
      cArp: "@leadT a4:4 c5:4 f5:8 g5:4 f5:4 d5:8 e5:4 g5:4 b5:8 a5:4 e5:4 c5:8 a4:4 c5:4 f5:8 d5:4 b4:4 g4:8 c5:4 e5:4 g5:8 c5:16",
      aLead: "@leadT e4:4 g4:4 c5:8 d5:4 b4:4 g4:8 c5:4 e5:4 a4:8 a4:4 c5:4 f5:8 e5:6 d5:2 c5:4 g4:4 b4:6 c5:2 d5:8 c5:4 a4:4 f4:4 a4:4 g4:8 b4:4 d5:4",
      bLead: "@lead a4:6 b4:2 c5:4 e5:4 f5:8 e5:4 c5:4 e5:6 d5:2 c5:4 g4:4 d5:8 b4:4 g4:4 c5:4 b4:4 a4:4 e4:4 f4:4 a4:4 c5:4 f5:4 g5:8 f5:4 d5:4 b4:4 d5:4 g5:8",
      cLead: "@bubF !c0.12 !s0.0015 F+3:16 G+3:16 Em+3:16 Am+3:16 F+3:16 G+3:16 C+3:16 C+4:16",
    },
    intro: ["iBass", "iLead", "iArp"],
    ch: ["aBass bBass cBass aBass bBass", "aLead bLead cLead aLead bLead", "aArp bArp cArp aArp bArp"],
  };

  /* ---------- Jingles ---------- */
  const j_clear = {
    once: true, speed: 5, filter: { cut: 0.5, res: 0.4 }, start: ["bass", "lead", "arp"], drums: DRUMS, ins: INS,
    pat: { b: "K:2 e2:2 S:2 e2:2 K:2 b1:2 S:1 S:1 S:1 S:1 K:4 e2:12", l: "e5:2 g#5:2 b5:2 e6:6 d#6:2 f#6:2 e6:8 r:8", a: "E4:6 E4:2 B4:8 E5:8 r:8" },
    ch: ["b", "l", "a"],
  };
  const j_gameover = {
    once: true, speed: 8, filter: { cut: 0.35, res: 0.5 }, start: ["bassS", "leadT", "arpS"], drums: DRUMS, ins: INS,
    pat: { b: "a2:4 b2:4 e2:16", l: "c5:2 b4:2 a4:2 f#4:2 g4:4 e4:12", a: "Am4:4 B4:4 Em4:16" },
    ch: ["b", "l", "a"],
  };
  const j_victory = {
    once: true, speed: 6, filter: { cut: 0.45, res: 0.5 }, start: ["bass", "lead", "arp"], drums: DRUMS, ins: INS,
    pat: {
      b: "K:2 e2:2 e3:2 e2:2 S:2 c2:2 c3:2 c2:2 K:2 d2:2 d3:2 d2:2 S:2 b1:2 S:1 S:1 S:1 S:1 K:4 e2:24",
      l: "e5:2 e5:2 e5:2 g5:6 f#5:2 g5:2 a5:6 g5:2 a5:2 b5:6 d#6:2 f#6:2 b6:8 g#6:16",
      a: "Em4:8 C4:8 D4:8 B4:8 E5:28",
    },
    ch: ["b", "l", "a"],
  };

  root.TUNES = { title, shop, level1, level2, level3, level4, level5, level6, level7, level8, boss, boss2, boss3, ending, j_clear, j_gameover, j_victory };
  if (typeof module !== "undefined" && module.exports) module.exports = root.TUNES;
})(typeof window !== "undefined" ? (window.XA = window.XA || {}) : this);
