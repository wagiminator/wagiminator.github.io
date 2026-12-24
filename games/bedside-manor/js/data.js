/* BEDSIDE MANOR: rooms, objects, diseases, staff and the level – all the numbers in one place */
"use strict";

(function (XA) {
  const D = (XA.D = {});

  /* ---------- objects ----------
     fw x fh: footprint facing +j (front towards the lower left); turned objects swap it and face +i.
     use: where people stand or sit, relative to the object in its unturned direction ([di, dj], pose).
       "p" patient, "s" staff; pose "stand", "sit", "lie", "in" (inside a machine, hidden behind it)
     wall: true = wants to stand with its back against a wall */
  D.OBJ = {
    // corridor
    // the counter is drawn facing the viewer, so it stands on a 3 x 3 square: receptionist at the back corner, patients at the front corner
    reception:   { name: "Reception Desk", spr: "reception", fw: 3, fh: 3, cost: 1000, corridor: true, wall: false,
                   use: { s: [[-1, -1], "stand"], p: [[2.6, 2.6], "stand"] }, staffDraw: [1.45, 1.45], info: "Patients register here. Needs a receptionist." },
    bench:       { name: "Bench", spr: "bench", fw: 2, fh: 1, cost: 80, corridor: true, inRooms: true, seats: [[0.17, 0.5], [0.5, 0.5], [0.83, 0.5]], seatPx: [[-49, -57.5], [-21, -47.5], [6, -36.5]], info: "Waiting patients sit here." },
    drinks:      { name: "Drinks Machine", spr: "drinks", fw: 1, fh: 1, cost: 300, corridor: true, use: { p: [[0, 1], "stand"] }, price: 20, info: "Thirsty patients buy a can – $20 a drink." },
    cooler:      { name: "Water Cooler", spr: "cooler", fw: 1, fh: 1, cost: 150, corridor: true, inRooms: true, use: { p: [[0, 1], "stand"] }, info: "Free water for thirsty patients." },
    plant:       { name: "Plant", spr: "plant", fw: 1, fh: 1, cost: 50, corridor: true, inRooms: true, plant: true, info: "Cheers people up. The handyman waters it." },
    bin:         { name: "Bin", spr: "bin", fw: 1, fh: 1, cost: 40, corridor: true, inRooms: true, bin: true, info: "Patients throw their cans in here." },
    magazines:   { name: "Magazine Rack", spr: "magazines", fw: 1, fh: 1, cost: 60, corridor: true, inRooms: true, fun: true, info: "Less boredom in the waiting area." },
    radiator:    { name: "Radiator", spr: "radiator", fw: 1, fh: 1, cost: 100, corridor: true, inRooms: true, warm: true, info: "Keeps the corridor cosy." },
    extinguisher:{ name: "Fire Extinguisher", spr: "extinguisher", fw: 1, fh: 1, cost: 30, corridor: true, inRooms: true, info: "Safety first. Pure decoration." },
    // rooms
    gpdesk:      { name: "Desk", spr: "gpdesk", fw: 2, fh: 1, chair: "chair_doc", use: { s: [[0.5, -1], "sit"], p: [[0.5, 1], "stand"] } },
    cabinet:     { name: "Filing Cabinet", spr: "cabinet", fw: 1, fh: 1, cost: 150, rooms: ["gp", "exam", "scope", "psych"], tidy: true, info: "Tidy notes: treatments here go a little faster." },
    bookshelf:   { name: "Bookshelf", spr: "bookshelf", fw: 1, fh: 1, cost: 120, rooms: ["gp", "exam", "scope", "psych", "staff"], smart: true, info: "Reference books: a little more certainty in every diagnosis." },
    couch:       { name: "Examination Couch", spr: "couch", fw: 2, fh: 1, sitPx: [-9, -53], liePx: [-17, -74], lieRot: 6.5, use: { p: [[0.5, 0], "lie"], s: [[0.5, 1], "stand"] } },
    screen:      { name: "Privacy Screen", spr: "screen", fw: 2, fh: 1, cost: 90, rooms: ["gp", "exam", "scope", "pharmacy", "toilets"], cosy: true, info: "Patients feel more at ease in this room." },
    basin:       { name: "Wash Basin", spr: "basin", fw: 1, fh: 1, cost: 200, rooms: ["gp", "exam", "scope", "pharmacy", "psych", "sunlamp", "shrinker"], clean: true, info: "Clean hands: treatments here succeed a little more often." },
    scanner:     { name: "Brain-o-Scope", spr: "scanner", fw: 2, fh: 2, sitPx: [6, -33], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    counter:     { name: "Pharmacy Counter", spr: "counter", fw: 2, fh: 1, use: { s: [[-1, 0.1], "stand"], p: [[0.5, 1], "stand"] } },
    medcab:      { name: "Medicine Cabinet", spr: "medcab", fw: 1, fh: 1, cost: 250, rooms: ["pharmacy", "gp"], clean: true, info: "Well stocked: treatments here succeed a little more often." },
    chaise:      { name: "Chaise Longue", spr: "chaise", fw: 2, fh: 1, sitPx: [-10, -43], liePx: [-23, -49], use: { p: [[0.5, 0], "lie"] } },
    armchair:    { name: "Armchair", spr: "armchair", fw: 1, fh: 1, cost: 200, rooms: ["staff", "psych"], use: { s: [[0, 0], "sit"] }, seats: [[0.5, 0.5]], seatPx: [[-1, -27]], sitPx: [-1, -27], info: "One more comfy seat for tired staff." },
    sunlamp:     { name: "Sunlamp", spr: "sunlamp", fw: 2, fh: 2, sitPx: [45, -44], inScale: 0.84, inTop: 46, machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    shrinker:    { name: "Snoot Shrinker", spr: "shrinker", fw: 2, fh: 2, sitPx: [1, -45], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    cubicle:     { name: "Toilet Cubicle", spr: "cubicle", fw: 1, fh: 1, cost: 300, rooms: ["toilets"], info: "One more cubicle: shorter queues for the loo.", use: { p: [[0, 0], "in"] } },
    handbasin:   { name: "Hand Basin", spr: "handbasin", fw: 1, fh: 1, cost: 150, rooms: ["toilets"], cosy: true, info: "Patients leave the loo a little happier.", use: { p: [[0, 1], "stand"] } },
    sofa:        { name: "Sofa", spr: "sofa", fw: 2, fh: 1, cost: 350, rooms: ["staff"], use: { s: [[0.5, 0], "sit"] }, seats: [[0.25, 0.5], [0.75, 0.5]], seatPx: [[-22.9, -43.1], [-2.7, -33.8]], info: "Two more seats for tired staff." },
    coffee:      { name: "Coffee Bar", spr: "coffee", fw: 1, fh: 1, cost: 300, rooms: ["staff"], perk: true, info: "Staff recover faster after a coffee.", use: { s: [[0, 1], "stand"] } },
    table:       { name: "Table & Chairs", spr: "table", fw: 2, fh: 2, cost: 180, rooms: ["staff"], cosy: true, info: "A nice spot for a break: staff recover a little faster." },
  };
  D.CORRIDOR = ["reception", "bench", "drinks", "cooler", "plant", "bin", "magazines", "radiator", "extinguisher"];
  // extra furniture for the rooms (decoration from the hall can go into rooms too)
  D.EQUIP = ["cabinet", "bookshelf", "screen", "basin", "medcab", "armchair", "sofa", "table", "coffee", "cubicle", "handbasin"];

  /* ---------- rooms ----------
     items: what the room gets, in order of importance; "main" is the object a patient uses.
     need: what the player has to put in before the room opens (included in the price).
     staff: who works there; kind: diag (adds to the diagnosis), cure, gp, need (toilets), rest (staff room) */
  D.ROOMS = {
    gp:       { name: "GP's Office", short: "GP's Office", cost: 2500, w: 4, h: 4, staff: "doctor", kind: "gp", floor: 2, wall: "#cfe3d8", time: 4,
                items: ["gpdesk", "cabinet", "bookshelf"], main: "gpdesk", need: ["gpdesk", "cabinet"], info: "The first stop: the doctor finds out what is wrong and sends patients on." },
    exam:     { name: "Examination Room", short: "Examination", cost: 2000, w: 4, h: 4, staff: "doctor", kind: "diag", diag: 0.32, floor: 1, wall: "#d7e6f2", time: 4,
                items: ["couch", "screen", "basin"], main: "couch", need: ["couch", "screen"], info: "A thorough check-up – the diagnosis gets more certain." },
    scope:    { name: "Brain-o-Scope", short: "Brain-o-Scope", cost: 6000, w: 5, h: 5, staff: "doctor", kind: "diag", diag: 0.55, floor: 1, wall: "#e6dcf2", time: 6, machine: true,
                items: ["scanner", "cabinet"], main: "scanner", need: ["scanner"], info: "Looks right inside the head. A big step towards the diagnosis." },
    pharmacy: { name: "Pharmacy", short: "Pharmacy", cost: 3500, w: 4, h: 4, staff: "nurse", kind: "cure", floor: 1, wall: "#f2e6cf", time: 3,
                items: ["counter", "medcab"], main: "counter", need: ["counter"], info: "Pills, syrups and drops. Cures four diseases." },
    psych:    { name: "Psychiatry", short: "Psychiatry", cost: 4000, w: 5, h: 4, staff: "doctor", psych: true, kind: "cure", floor: 3, wall: "#ead6e4", time: 8,
                items: ["chaise", "armchair", "bookshelf"], main: "chaise", need: ["chaise", "armchair"], info: "Talks people out of strange ideas. Needs a doctor trained in psychiatry." },
    sunlamp:  { name: "Sunlamp Studio", short: "Sunlamp", cost: 5000, w: 5, h: 5, staff: "doctor", kind: "cure", floor: 2, wall: "#fbeec4", time: 6, machine: true,
                items: ["sunlamp", "cabinet"], main: "sunlamp", need: ["sunlamp"], info: "Blasts away personal rain clouds with pure sunshine." },
    shrinker: { name: "Snoot Shrinker", short: "Snoot Shrinker", cost: 6500, w: 5, h: 5, staff: "doctor", kind: "cure", floor: 1, wall: "#d6eef0", time: 6, machine: true,
                items: ["shrinker", "cabinet"], main: "shrinker", need: ["shrinker"], info: "Squeezes oversized noses back to normal. Mostly painless." },
    toilets:  { name: "Toilets", short: "Toilets", cost: 1500, w: 3, h: 4, kind: "need", floor: 4, wall: "#d8f0e6", time: 3,
                items: ["cubicle*", "handbasin"], main: "cubicle", need: ["cubicle", "cubicle", "handbasin"], info: "Everybody has to go sometime." },
    staff:    { name: "Staff Room", short: "Staff Room", cost: 2000, w: 4, h: 4, kind: "rest", floor: 3, wall: "#f0dccc", time: 0,
                items: ["sofa", "coffee", "table"], main: "sofa", need: ["sofa"], info: "Tired staff put their feet up here." },
    research: { name: "Research Lab", short: "Research", cost: 5000, w: 4, h: 4, staff: "doctor", kind: "research", floor: 2, wall: "#dfe6cf", time: 0,
                items: ["gpdesk", "bookshelf", "cabinet"], main: "gpdesk", need: ["gpdesk", "bookshelf"], info: "A doctor works out new rooms and better treatments here. The cleverer the doctor, the faster it goes." },
  };
  D.ROOM_ORDER = ["gp", "exam", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toilets", "staff", "research"];
  // research points a room needs before it can be built (where a level keeps it locked)
  D.RESEARCH = { scope: 18, sunlamp: 22, shrinker: 26, psych: 16 };
  D.IMPROVE = 24;        // points for each step of better cures and better diagnosis (+4 % each, five steps)

  /* ---------- diseases ---------- */
  D.DISEASES = {
    raincloud: { name: "Personal Raincloud", cure: "sunlamp", fee: 1200, diff: 0.45, fx: "cloud",
                 text: "A small, very personal rain cloud follows the patient everywhere. Umbrellas only make it sulk." },
    bulbnose:  { name: "Bulb Nose", cure: "shrinker", fee: 1500, diff: 0.4, fx: "nose",
                 text: "The nose has swollen to the size of a pear and glows in the dark. Handy, but embarrassing." },
    polkapox:  { name: "Polka Pox", cure: "pharmacy", fee: 700, diff: 0.25, fx: "dots",
                 text: "Bright green polka dots all over. Not contagious, just loud." },
    echoears:  { name: "Echo Ears", cure: "pharmacy", fee: 600, diff: 0.35, fx: "rings",
                 text: "Everything is heard twice. Everything is heard twice. Drops quieten the echo." },
    jellyknees:{ name: "Jelly Knees", cure: "pharmacy", fee: 650, diff: 0.3, fx: "wobble",
                 text: "The knees have turned to jelly. The patient wobbles like a pudding on a train." },
    statichair:{ name: "Static Hair", cure: "pharmacy", fee: 700, diff: 0.3, fx: "spark",
                 text: "Hair stands on end and crackles. Shaking hands is not recommended." },
    disco:     { name: "Disco Fever", cure: "psych", fee: 1100, diff: 0.5, fx: "note",
                 text: "The patient cannot stop dancing. The music is only in their head." },
    mirror:    { name: "Mirror Mania", cure: "psych", fee: 1000, diff: 0.55, fx: "mirror",
                 text: "Utterly fascinated by their own reflection. Has not looked away since Tuesday." },
    grumble:   { name: "Grumble Tummy", cure: "pharmacy", fee: 650, diff: 0.3, fx: "note",
                 text: "The stomach growls like a small dog. Lately it has started to answer back." },
    teaspoon:  { name: "Teaspoon Syndrome", cure: "psych", fee: 1050, diff: 0.5, fx: "spoon",
                 text: "Firmly believes they are a teaspoon and refuses to be put away in a drawer." },
    foggy:     { name: "Foggy Noggin", cure: "sunlamp", fee: 1250, diff: 0.45, fx: "fog",
                 text: "A thick grey fog hangs around the head. Thoughts wander off into it and get lost." },
    honker:    { name: "Honking Hooter", cure: "shrinker", fee: 1400, diff: 0.4, fx: "nose",
                 text: "The nose has grown to twice its size and honks like a goose at every sneeze." },
  };
  // ailments that can spread from patient to patient
  D.CATCHING = ["polkapox", "echoears", "statichair", "grumble"];

  /* ---------- staff ---------- */
  D.STAFF = {
    doctor:       { name: "Doctor", sprites: ["doc1", "doc2", "doc3", "doc4"], wage: [900, 2300], speed: 2.2 },
    nurse:        { name: "Nurse", sprites: ["nurse1", "nurse2", "nurse3", "nurse4"], wage: [600, 1100], speed: 2.2 },
    handyman:     { name: "Handyman", sprites: ["handy", "handy2"], wage: [450, 600], speed: 2.0 },
    receptionist: { name: "Receptionist", sprites: ["recep", "recep2"], wage: [400, 550], speed: 2.0 },
  };
  // first names follow the figure: women get women's names, men get men's names
  D.FIRST_F = ["Ada", "Cora", "Edna", "Gwen", "Iris", "Kitty", "Mabel", "Olive", "Queenie", "Sybil", "Ursula", "Winnie", "Yolanda", "Dot", "Hattie", "Peggy", "Rosalind", "Bunty"];
  D.FIRST_M = ["Basil", "Dexter", "Felix", "Hector", "Jasper", "Lionel", "Nigel", "Percy", "Rupert", "Theo", "Vernon", "Xander", "Zeb", "Cyril", "Monty", "Reggie", "Wilf", "Ambrose"];
  D.FEMALE = { doc2: 1, doc4: 1, nurse1: 1, nurse3: 1, recep: 1, handy2: 1, pat1: 1, pat3: 1, pat5: 1, pat6: 1, pat8: 1 };
  D.LAST = ["Pockett", "Fumble", "Bandage", "Snodgrass", "Wobble", "Pillbury", "Plaster", "Sneezby", "Quill", "Murmur", "Splint", "Pottle", "Hiccup", "Bramble", "Tweedle", "Gauze", "Muddle", "Crumpet", "Fizzwick", "Noodle"];
  D.PATIENT_SPRITES = ["pat0", "pat1", "pat2", "pat3", "pat4", "pat5", "pat6", "pat7", "pat8", "pat9"];

  /* ---------- the levels ----------
     rooms: what can be built; locked: rooms that need research first; events: how often (in days) things happen, 0 = never;
     maxCollapse: the hospital closes when more patients than this collapse */
  D.LEVELS = [
    { name: "Little Mumbling", money: 50000, rep: 300, months: 12, loanMax: 30000, maxCollapse: 30,
      map: { W: 34, H: 28, b: [5, 5, 24, 18], door: 16 },
      goals: { cured: 130, rep: 600, money: 110000 },
      rooms: ["gp", "exam", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toilets", "staff"], locked: [],
      diseases: ["raincloud", "bulbnose", "polkapox", "echoears", "jellyknees", "statichair", "disco", "mirror"],
      // the day each ailment first turns up: the simple ones first, the ones that need special rooms later
      unlock: { polkapox: 0, echoears: 0, jellyknees: 8, statichair: 14, disco: 24, mirror: 34, raincloud: 44, bulbnose: 60 },
      events: { emergency: 75, vip: 110, epidemic: 0, quake: 0, demands: false },
      intro: "Welcome to Little Mumbling Cottage Hospital! The village is full of strange ailments and the old manor stands empty. Build a reception and a GP's office first, hire a receptionist and a doctor – then the patients can come." },
    { name: "Upper Wobbling", money: 45000, rep: 300, months: 12, loanMax: 40000, maxCollapse: 25,
      map: { W: 40, H: 32, b: [5, 5, 30, 21], door: 19 },
      goals: { cured: 180, rep: 650, money: 120000 },
      rooms: ["gp", "exam", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toilets", "staff", "research"], locked: ["scope", "sunlamp"],
      diseases: ["raincloud", "bulbnose", "polkapox", "echoears", "jellyknees", "statichair", "disco", "mirror", "grumble", "teaspoon", "foggy"],
      unlock: { polkapox: 0, grumble: 0, echoears: 6, jellyknees: 12, disco: 20, statichair: 26, teaspoon: 34, bulbnose: 44, mirror: 52, raincloud: 64, foggy: 80 },
      events: { emergency: 50, vip: 95, epidemic: 85, quake: 0, demands: true },
      intro: "The cottage hospital did so well that the trustees bought the old spa hotel in Upper Wobbling. It is bigger, the villagers are odder, and the Brain-o-Scope and the Sunlamp have to be worked out in a Research Lab first. Watch out for catching ailments – the health inspector is never far away." },
    { name: "Muddlecombe", money: 40000, rep: 250, months: 15, loanMax: 50000, maxCollapse: 20,
      map: { W: 44, H: 36, b: [5, 5, 34, 25], door: 21 },
      goals: { cured: 260, rep: 700, money: 150000 },
      rooms: ["gp", "exam", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toilets", "staff", "research"], locked: ["scope", "psych", "sunlamp", "shrinker"],
      diseases: ["raincloud", "bulbnose", "polkapox", "echoears", "jellyknees", "statichair", "disco", "mirror", "grumble", "teaspoon", "foggy", "honker"],
      unlock: { polkapox: 0, grumble: 0, echoears: 0, statichair: 8, jellyknees: 14, disco: 22, teaspoon: 28, mirror: 40, foggy: 50, raincloud: 58, bulbnose: 70, honker: 84 },
      events: { emergency: 40, vip: 80, epidemic: 70, quake: 95, demands: true },
      intro: "Muddlecombe sits on a wobbly bit of the map: the ground shakes now and then, and machines that are already worn can blow up. Everything special has to be researched. The town is large, impatient and expects the best hospital in the county." },
  ];
  // the sandbox: what the player can choose (index into each list)
  D.SANDBOX = {
    sizes: [
      { name: "Small", map: { W: 34, H: 28, b: [5, 5, 24, 18], door: 16 }, crowd: 40 },
      { name: "Medium", map: { W: 40, H: 32, b: [5, 5, 30, 21], door: 19 }, crowd: 50 },
      { name: "Large", map: { W: 44, H: 36, b: [5, 5, 34, 25], door: 21 }, crowd: 60 },
      { name: "Huge", map: { W: 52, H: 42, b: [5, 5, 42, 31], door: 25 }, crowd: 75 },
    ],
    money: [25000, 50000, 100000, 250000, 1000000],
    rep: [100, 300, 500, 800],
    rate: [0.6, 1, 1.5, 2.2],
    often: { emergency: [0, 90, 50, 28], vip: [0, 150, 90, 50], epidemic: [0, 120, 75, 40], quake: [0, 150, 95, 55] },
    unlock: { polkapox: 0, echoears: 0, grumble: 6, jellyknees: 12, statichair: 18, disco: 24, teaspoon: 32, mirror: 40, foggy: 50, raincloud: 58, bulbnose: 68, honker: 80 },
    defaults: { size: 1, money: 1, rep: 1, patients: 1, ailments: 0, research: 0, emergency: 2, vip: 2, epidemic: 0, quake: 0, demands: 0, winter: 1, bankrupt: 1 },
  };
  // difficulty: start money, patience, prices of building and wages, how often the patients come
  D.DIFF = {
    easy:   { name: "Easy",   money: 1.3, patience: 1.3, cost: 0.85, rate: 0.9, rep: 1.2 },
    normal: { name: "Normal", money: 1,   patience: 1,   cost: 1,    rate: 1,   rep: 1 },
    hard:   { name: "Hard",   money: 0.8, patience: 0.8, cost: 1.15, rate: 1.12, rep: 0.85 },
  };
  D.VIPS = ["Sir Reginald Pumphrey", "Lady Arabella Fothergill", "The Mayor of Wobbling", "Professor Ignatius Bunce", "Dame Prudence Willoughby", "Councillor Horace Tibbs"];

  /* ---------- the public address system ---------- */
  D.PA = {
    welcome: "Welcome to Bedside Manor. Please mind the doctors.",
    needGP: "Patients are waiting. Is there a doctor in the house?",
    needRecep: "Would a receptionist please report to the front desk.",
    needRoom: "A patient needs a room we do not have.",
    breakdown: "A machine has broken down. Handyman, please.",
    queue: "Thank you for waiting. And waiting. And waiting.",
    cured: "Another patient leaves in perfect health.",
    litter: "Please do not feed the floor.",
    vip: "Attention: we have a very important visitor.",
    month: "The monthly accounts are ready.",
    emergency: "Emergency! Emergency! Patients arriving at the front door.",
    epidemic: "Would all staff please wash their hands. Twice.",
    quake: "Please remain calm. The building is just a little nervous.",
    raise: "A member of staff would like a word about money.",
  };
})(window.XA);
