// Species: body, speed, senses and behaviour. Lengths in metres, speeds in m/s.
// temper: flee (runs), defend (runs, charges when hurt and close), stand (faces the danger, swings its tail), hunt (predator)
// tranq: darts needed to put an adult to sleep (twice that kills). damage: what a hit does to the hunter (100 = dead).
// sounds: call (calm), alarm, hurt; rate shifts the pitch for size.
export const SPECIES = {
  edmonto: {
    name: "Edmontosaurus", anim: "edmonto_anim.glb", clipSpeed: { walk: 1.8, run: 7.5 }, length: 10, legs: 4, tailBones: 6,
    walk: 1.8, run: 7.5, turn: 0.9, hp: 220, sight: 120, hearing: 300, smell: 180, temper: "flee", tranq: 2, damage: 45,
    sounds: { call: "edmo_call", alarm: "edmo_alarm", hurt: "edmo_alarm" }, rate: 1, heavy: 0.7, color: "#d8c870",
  },
  trike: {
    name: "Triceratops", anim: "trike_anim.glb", clipSpeed: { walk: 1.6, run: 6.0 }, length: 8.5, legs: 4, tailBones: 5,
    walk: 1.6, run: 6.0, turn: 0.9, hp: 260, sight: 90, hearing: 260, smell: 140, temper: "defend", tranq: 3, damage: 75,
    sounds: { call: "trike_call", alarm: "trike_snort", hurt: "trike_snort" }, rate: 1, heavy: 0.8, color: "#f0d060",
  },
  pachy: {
    name: "Pachycephalosaurus", anim: "pachy_anim.glb", clipSpeed: { walk: 1.5, run: 7.0 }, length: 4.5, legs: 2, tailBones: 6,
    walk: 1.5, run: 7.0, turn: 1.4, hp: 110, sight: 95, hearing: 230, smell: 120, temper: "defend", tranq: 1, damage: 40,
    sounds: { call: "pachy_call", alarm: "pachy_alarm", hurt: "pachy_alarm" }, rate: 1, heavy: 0, color: "#e8b070",
  },
  ankylo: {
    name: "Ankylosaurus", anim: "ankylo_anim.glb", clipSpeed: { walk: 1.2, run: 3.2 }, length: 6.5, legs: 4, tailBones: 6,
    walk: 1.2, run: 3.2, turn: 0.8, hp: 340, sight: 60, hearing: 200, smell: 170, temper: "stand", tranq: 3, damage: 65, armor: true,
    sounds: { call: "ankylo_grunt", alarm: "ankylo_grunt", hurt: "ankylo_grunt" }, rate: 1, heavy: 0.6, color: "#c89060",
  },
  rex: {
    name: "Tyrannosaurus", anim: "rex_anim.glb", clipSpeed: { walk: 2.2, run: 8.6 }, length: 12.3, legs: 2, tailBones: 6,
    walk: 2.2, run: 8.6, turn: 1.1, hp: 420, sight: 140, hearing: 420, smell: 260, temper: "hunt", tranq: 4, damage: 100,
    sounds: { call: "rex_growl", alarm: "rex_roar", hurt: "rex_hurt", roar: "rex_roar" }, rate: 0.9, heavy: 1.2, color: "#ff5040",
  },
};
