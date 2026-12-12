/* Kumite Crown: the four fighters, their normal moves and their special moves */
"use strict";

(function (KC) {
  // Normal moves. Times are in ticks (60 per second). The hit box is placed at the
  // front-most point of the attack frame (fist or foot), measured from the sprite.
  // level: high/mid hits standing and crouching guards, low must be blocked crouching,
  // over (jump attacks) must be blocked standing.
  const NORMALS = {
    lp:  { frame: "lp",  pre: "idle1", start: 3, active: 3, rec: 7,  dmg: 4,  stun: 4,  hs: 12, bs: 8,  push: 3.2, level: "high", sfx: "lp", whiff: "swL", voice: 0.25, cancel: true },
    hp:  { frame: "hp",  pre: "idle1", start: 6, active: 4, rec: 16, dmg: 11, stun: 12, hs: 19, bs: 13, push: 4.6, level: "high", sfx: "hp", whiff: "swH", voice: 0.6, shake: 2 },
    lk:  { frame: "lk",  pre: "walk0", start: 4, active: 3, rec: 9,  dmg: 5,  stun: 5,  hs: 13, bs: 9,  push: 3.4, level: "mid",  sfx: "lk", whiff: "swL", voice: 0.25, cancel: true },
    hk:  { frame: "hk",  pre: "lk",    start: 8, active: 4, rec: 18, dmg: 13, stun: 14, hs: 20, bs: 14, push: 5.0, level: "high", sfx: "hk", whiff: "swH", voice: 0.6, shake: 2 },
    clp: { frame: "clp", pre: "crouch", start: 3, active: 3, rec: 7, dmg: 4,  stun: 4,  hs: 12, bs: 8,  push: 3.0, level: "mid",  sfx: "lp", whiff: "swL", voice: 0.2, crouch: true, cancel: true },
    chp: { frame: "clp", pre: "crouch", start: 5, active: 4, rec: 14, dmg: 9, stun: 10, hs: 17, bs: 12, push: 4.0, level: "mid",  sfx: "hp", whiff: "swH", voice: 0.5, crouch: true, reach: 6 },
    clk: { frame: "chk", pre: "crouch", start: 4, active: 3, rec: 9, dmg: 5,  stun: 4,  hs: 13, bs: 9,  push: 3.0, level: "low",  sfx: "lk", whiff: "swL", voice: 0.2, crouch: true, cancel: true, short: 14 },
    chk: { frame: "chk", pre: "crouch", start: 7, active: 4, rec: 22, dmg: 11, stun: 12, hs: 0,  bs: 14, push: 2.0, level: "low",  sfx: "hk", whiff: "swH", voice: 0.6, crouch: true, kd: true },
    jlp: { frame: "jp",  air: true, start: 3, active: 10, rec: 0, dmg: 6,  stun: 6,  hs: 14, bs: 9,  push: 2.6, level: "over", sfx: "lp", whiff: "swL", voice: 0.2 },
    jhp: { frame: "jp",  air: true, start: 5, active: 7,  rec: 0, dmg: 11, stun: 12, hs: 18, bs: 12, push: 3.2, level: "over", sfx: "hp", whiff: "swH", voice: 0.5 },
    jlk: { frame: "jk",  air: true, start: 3, active: 12, rec: 0, dmg: 6,  stun: 6,  hs: 14, bs: 9,  push: 2.6, level: "over", sfx: "lk", whiff: "swL", voice: 0.2 },
    jhk: { frame: "jk",  air: true, start: 5, active: 8,  rec: 0, dmg: 12, stun: 13, hs: 18, bs: 12, push: 3.2, level: "over", sfx: "hk", whiff: "swH", voice: 0.5 },
  };

  /* Special moves:  S1 = ↓ ↘ → + punch   S2 = ↓ ↘ → + kick   (or the special buttons)
     Each special is a small script run by the fighter (see fighter.js: runSpecial). */
  const ROSTER = [
    {
      id: "tora", name: "TORA", country: "JAPAN", stage: 1, h: 168, push: 38,
      walk: 2.3, back: 1.8, jumpV: -9.6, jumpX: 3.0, hp: 1000, power: 1.0, speed: 1.0,
      color: "#3a4fb8", bio: ["Karate master of a mountain temple.", "Hunts the strongest fighters to", "test his tiger style."],
      quote: "Train harder. Then come back.",
      s1: { name: "TORA BLAST", type: "projectile", fx: "orb", charge: 12, after: 22, speed: 4.6, dmg: 11, chip: 3, stun: 10 },
      s2: { name: "RISING FANG", type: "rising", vy: -10.5, vx: 1.6, invuln: 7, dmg: 14, stun: 14, rec: 14 },
      voice: "male", desc: "Fireball. Uppercut that beats jumps.",
    },
    {
      id: "valka", name: "VALKA", country: "NORWAY", stage: 2, h: 170, push: 38,
      walk: 2.1, back: 1.7, jumpV: -9.4, jumpX: 2.9, hp: 1040, power: 1.08, speed: 0.95,
      color: "#c23a2a", bio: ["Shield-maiden from the frozen fjords.", "Her hammer fists shake the ground", "like a winter storm."],
      quote: "Go home and sing of your defeat!",
      s1: { name: "FROST HAMMER", type: "ground", fx: "ice", charge: 16, after: 26, speed: 3.7, dmg: 12, chip: 3, stun: 12 },
      s2: { name: "STORM SPIN", type: "spin", time: 40, vx: 2.6, hits: 3, every: 12, dmg: 4, stun: 5, rec: 20 },
      voice: "female", desc: "Ground shockwave (block low). Spinning arms.",
    },
    {
      id: "ginga", name: "GINGA", country: "BRAZIL", stage: 3, h: 164, push: 34,
      walk: 2.7, back: 2.2, jumpV: -10.0, jumpX: 3.4, hp: 980, power: 1.0, speed: 1.12,
      color: "#1f9a4e", bio: ["Capoeira queen of the carnival streets.", "Never stops moving, never stops", "smiling, never stops kicking."],
      quote: "You can't stop the rhythm!",
      s1: { name: "MEIA LUA", type: "dashkick", pre: 6, time: 20, vx: 4.6, dmg: 12, stun: 12 },
      s2: { name: "SAMBA FLIP", type: "flip", vy: -9.0, vx: 3.2, invuln: 8, dmg: 12, stun: 12, rec: 10 },
      voice: "female", desc: "Dashing spin kick. Flip kick from above.",
    },
    {
      id: "batu", name: "BATU", country: "MONGOLIA", stage: 4, h: 186, push: 48,
      walk: 2.0, back: 1.6, jumpV: -8.9, jumpX: 2.6, hp: 1140, power: 1.24, speed: 0.9,
      color: "#b0283c", bio: ["Undefeated wrestling champion of", "the steppe festival. Strong as a", "mountain, proud as an eagle."],
      quote: "The steppe has a new legend!",
      s1: { name: "STEPPE CHARGE", type: "charge", time: 32, vx: 5.0, armor: 1, dmg: 13, stun: 12 },
      s2: { name: "EAGLE SLAM", type: "grab", range: 84, dmg: 24, stun: 20 },
      voice: "male", desc: "Armoured shoulder charge. Grab slam up close.",
    },
    {
      id: "mirae", name: "MIRAE", country: "KOREA", stage: 5, h: 160, push: 34,
      walk: 2.6, back: 2.1, jumpV: -10.0, jumpX: 3.3, hp: 950, power: 0.93, speed: 1.1,
      color: "#ff6ab4", bio: ["Pop idol and taekwondo black belt.", "Sells out stadiums at night and", "kicks the competition by day."],
      quote: "Thank you, fans! Saranghae!",
      s1: { name: "HEART BEAT", type: "projectile", fx: "wave", charge: 12, after: 20, speed: 5.2, dmg: 10, chip: 3, stun: 9 },
      s2: { name: "ENCORE KICK", type: "rising", vy: -10.0, vx: 2.2, invuln: 6, dmg: 13, stun: 13, rec: 14 },
      voice: "female", desc: "Fast sound wave. Spinning kick that beats jumps.",
    },
    {
      id: "frida", name: "FRIDA", country: "SWEDEN", stage: 6, h: 166, push: 36,
      walk: 2.2, back: 1.8, jumpV: -9.5, jumpX: 3.0, hp: 1000, power: 1.02, speed: 1.0,
      color: "#7fd8ff", bio: ["Princess of the ice palace in the", "far north. Her touch freezes rivers;", "her temper melts nothing."],
      quote: "Your fire has gone cold.",
      s1: { name: "FROST SHARD", type: "projectile", fx: "shard", charge: 14, after: 22, speed: 3.6, dmg: 12, chip: 3, stun: 12 },
      s2: { name: "GLACIER GLIDE", type: "dashkick", pre: 5, time: 22, vx: 5.2, dmg: 11, stun: 10, level: "low" },
      voice: "female", desc: "Slow ice shard. Sliding kick (block low).",
    },
    {
      id: "serafina", name: "SERAFINA", country: "ITALY", stage: 7, h: 168, push: 36,
      walk: 2.4, back: 2.0, jumpV: -9.8, jumpX: 3.1, hp: 1000, power: 1.05, speed: 1.05,
      color: "#d0203a", bio: ["Queen of the Venetian carnival.", "One smile and you forget to block.", "One kiss and you forget your name."],
      quote: "Ciao, bello. Better luck next time.",
      s1: { name: "BACIO FATALE", type: "projectile", fx: "kiss", charge: 10, after: 22, speed: 3.2, dmg: 8, chip: 2, stun: 26 },
      s2: { name: "TARANTELLA", type: "spin", time: 36, vx: 2.3, hits: 3, every: 11, dmg: 5, stun: 6, rec: 18 },
      voice: "female", desc: "Dizzying kiss. Spinning heel kicks.",
    },
    {
      id: "xenth", name: "XENTH", country: "UNKNOWN", stage: 8, h: 180, push: 38,
      walk: 2.3, back: 2.0, jumpV: -9.8, jumpX: 3.0, hp: 990, power: 1.04, speed: 1.0,
      color: "#40e0b0", bio: ["Visitor from a dying star. Came to", "study the strongest fighters on", "Earth. Up close. Very close."],
      quote: "Earthling specimen... analysed.",
      s1: { name: "PLASMA ORB", type: "projectile", fx: "plasma", charge: 12, after: 22, speed: 4.0, dmg: 11, chip: 3, stun: 11 },
      s2: { name: "PHASE SHIFT", type: "teleport", dmg: 13, stun: 13 },
      voice: "alien", desc: "Plasma orb. Teleports behind and slashes.",
    },
  ];

  KC.NORMALS = NORMALS;
  KC.ROSTER = ROSTER;
  KC.byId = (id) => ROSTER.find((r) => r.id === id);

  KC.STAGES = [
    null,
    { name: "TIGER TEMPLE", place: "Japan", music: "mus_stage1", fx: "petals", sky: "#f08a3c" },
    { name: "FJORD HARBOR", place: "Norway", music: "mus_stage2", fx: "snow", sky: "#16235c" },
    { name: "CARNIVAL STREET", place: "Brazil", music: "mus_stage3", fx: "confetti", sky: "#0a1450" },
    { name: "STEPPE FESTIVAL", place: "Mongolia", music: "mus_stage4", fx: "dust", sky: "#2f8ee6" },
    { name: "NEON STAGE", place: "Korea", music: "mus_stage5", fx: "confetti", sky: "#1a0838" },
    { name: "ICE PALACE", place: "Sweden", music: "mus_stage6", fx: "snow", sky: "#0a1840" },
    { name: "GRAND CANAL", place: "Italy", music: "mus_stage7", fx: "roses", sky: "#f09050" },
    { name: "MOTHERSHIP", place: "Orbit", music: "mus_stage8", fx: "spores", sky: "#06020f" },
  ];
})(window.KC);
