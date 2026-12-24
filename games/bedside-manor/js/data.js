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
    snacks:      { name: "Snack Machine", spr: "snacks", fw: 1, fh: 1, cost: 350, corridor: true, use: { p: [[0, 1], "stand"] }, price: 25, info: "Hungry patients buy a snack – $25 each. Very good for the litter industry." },
    jukebox:     { name: "Jukebox", spr: "jukebox", fw: 1, fh: 1, cost: 650, corridor: true, inRooms: true, fun: true, cosy: true, info: "Old hits for a new hip: everybody nearby is in a better mood." },
    aquarium:    { name: "Aquarium", spr: "aquarium", fw: 1, fh: 1, cost: 450, corridor: true, inRooms: true, fun: true, cosy: true, info: "Watching fish makes waiting bearable." },
    gel:         { name: "Hand Gel", spr: "gel", fw: 1, fh: 1, cost: 90, corridor: true, inRooms: true, gel: true, info: "Catching ailments spread far less around it." },
    statue:      { name: "Founder's Statue", spr: "statue", fw: 1, fh: 1, cost: 1500, corridor: true, inRooms: true, info: "Dr. Bedside himself. Visitors love it, and so does the hospital's reputation." },
    // rooms
    gpdesk:      { name: "Desk", spr: "gpdesk", fw: 2, fh: 1, chair: "chair_doc", use: { s: [[0.5, -1], "sit"], p: [[0.5, 1], "stand"] } },
    cabinet:     { name: "Filing Cabinet", spr: "cabinet", fw: 1, fh: 1, cost: 150, rooms: ["gp", "exam", "scope", "psych", "xray", "cardio", "ward"], tidy: true, info: "Tidy notes: treatments here go a little faster." },
    bookshelf:   { name: "Bookshelf", spr: "bookshelf", fw: 1, fh: 1, cost: 120, rooms: ["gp", "exam", "scope", "psych", "staff", "xray", "cardio", "training", "research"], smart: true, info: "Reference books: a little more certainty in every diagnosis." },
    couch:       { name: "Examination Couch", spr: "couch", fw: 2, fh: 1, sitPx: [-9, -53], liePx: [-17, -74], lieRot: 6.5, use: { p: [[0.5, 0], "lie"], s: [[0.5, 1], "stand"] } },
    screen:      { name: "Privacy Screen", spr: "screen", fw: 2, fh: 1, cost: 90, rooms: ["gp", "exam", "scope", "pharmacy", "toilets", "ward", "spa"], cosy: true, info: "Patients feel more at ease in this room." },
    basin:       { name: "Wash Basin", spr: "basin", fw: 1, fh: 1, cost: 200, rooms: ["gp", "exam", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "xray", "cardio", "toaster", "washer", "magnet", "painter", "spa", "ward", "canteen"], clean: true, info: "Clean hands: treatments here succeed a little more often." },
    scanner:     { name: "Brain-o-Scope", spr: "scanner", fw: 2, fh: 2, sitPx: [6, -33], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    counter:     { name: "Pharmacy Counter", spr: "counter", fw: 2, fh: 1, use: { s: [[-1, 0.1], "stand"], p: [[0.5, 1], "stand"] } },
    medcab:      { name: "Medicine Cabinet", spr: "medcab", fw: 1, fh: 1, cost: 250, rooms: ["pharmacy", "gp", "ward", "theatre"], clean: true, info: "Well stocked: treatments here succeed a little more often." },
    chaise:      { name: "Chaise Longue", spr: "chaise", fw: 2, fh: 1, sitPx: [-10, -43], liePx: [-23, -49], use: { p: [[0.5, 0], "lie"] } },
    armchair:    { name: "Armchair", spr: "armchair", fw: 1, fh: 1, cost: 200, rooms: ["staff", "psych"], use: { s: [[0, 0], "sit"] }, seats: [[0.5, 0.5]], seatPx: [[-1, -27]], sitPx: [-1, -27], info: "One more comfy seat for tired staff." },
    sunlamp:     { name: "Sunlamp", spr: "sunlamp", fw: 2, fh: 2, sitPx: [45, -44], inScale: 0.84, inTop: 46, machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    shrinker:    { name: "Snoot Shrinker", spr: "shrinker", fw: 2, fh: 2, sitPx: [1, -45], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    cubicle:     { name: "Toilet Cubicle", spr: "cubicle", fw: 1, fh: 1, cost: 300, rooms: ["toilets"], info: "One more cubicle: shorter queues for the loo.", use: { p: [[0, 0], "in"] } },
    handbasin:   { name: "Hand Basin", spr: "handbasin", fw: 1, fh: 1, cost: 150, rooms: ["toilets"], cosy: true, info: "Patients leave the loo a little happier.", use: { p: [[0, 1], "stand"] } },
    sofa:        { name: "Sofa", spr: "sofa", fw: 2, fh: 1, cost: 350, rooms: ["staff"], use: { s: [[0.5, 0], "sit"] }, seats: [[0.25, 0.5], [0.75, 0.5]], seatPx: [[-22.9, -43.1], [-2.7, -33.8]], info: "Two more seats for tired staff." },
    coffee:      { name: "Coffee Bar", spr: "coffee", fw: 1, fh: 1, cost: 300, rooms: ["staff"], perk: true, info: "Staff recover faster after a coffee.", use: { s: [[0, 1], "stand"] } },
    table:       { name: "Table & Chairs", spr: "table", fw: 2, fh: 2, cost: 180, rooms: ["staff"], cosy: true, info: "A nice spot for a break: staff recover a little faster." },
    // the big machines of the special rooms
    xray:        { name: "Bone-o-Rama", spr: "xray", fw: 2, fh: 2, standPx: [-24.5, -29], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    treadmill:   { name: "Heart-o-Meter", spr: "treadmill", fw: 2, fh: 2, runPx: [-3, -42], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    toaster:     { name: "Thaw-o-Matic", spr: "toaster", fw: 2, fh: 2, standPx: [6.5, -92], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    bath:        { name: "Bubble Spa", spr: "bath", fw: 2, fh: 2, sitPx: [-7, -56], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    washer:      { name: "Spin Doctor", spr: "washer", fw: 2, fh: 2, standPx: [-22, -58], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    magnet:      { name: "Gravity Magnet", spr: "magnet", fw: 2, fh: 2, standPx: [0, -59], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    painter:     { name: "Repaint Shop", spr: "painter", fw: 2, fh: 2, sitPx: [7, -53], machine: true, use: { p: [[0.5, 0.5], "in"], s: [[2, 0.5], "stand"] } },
    // the operating theatre: one surgeon in front of the table, one behind it
    optable:     { name: "Operating Table", spr: "optable", fw: 2, fh: 2, liePx: [-6, -89], lieRot: 1, sheet: "fo", machine: true, use: { p: [[0.5, 0.5], "lie"], s: [[0.5, 2], "stand"], s2: [[0.5, -1], "stand"] } },
    anaesth:     { name: "Sleepy-Gas Machine", spr: "anaesth", fw: 1, fh: 1, cost: 900, rooms: ["theatre"], tidy: true, info: "Patients drift off faster, so operations go a little quicker." },
    scrub:       { name: "Surgeon's Basin", spr: "scrub", fw: 1, fh: 1, cost: 600, rooms: ["theatre"], clean: true, info: "Clean hands: operations succeed a little more often." },
    trolley:     { name: "Instrument Trolley", spr: "trolley", fw: 1, fh: 1, cost: 350, rooms: ["theatre"], clean: true, info: "Saw, scissors, duck. Operations succeed a little more often." },
    // the ward
    bed:         { name: "Bed", spr: "bed", fw: 2, fh: 1, cost: 500, rooms: ["ward"], liePx: [-16, -62], lieRot: 2, sheet: "fb", use: { p: [[0.5, 0], "lie"] }, info: "One more bed: one more patient on the ward." },
    nursedesk:   { name: "Nurse's Desk", spr: "nursedesk", fw: 2, fh: 1, chair: "chair_recep", use: { s: [[0.5, -1], "sit"] } },
    drip:        { name: "Drip Stand", spr: "drip", fw: 1, fh: 1, cost: 120, rooms: ["ward", "theatre"], tidy: true, info: "Raspberry flavour. Patients on the ward are fit for the theatre sooner." },
    tv:          { name: "Television", spr: "tv", fw: 1, fh: 1, cost: 280, rooms: ["ward", "staff"], cosy: true, fun: true, info: "One channel, and it is snowing on it. Still, everybody is happier." },
    // the cafeteria
    servery:     { name: "Serving Counter", spr: "servery", fw: 2, fh: 1, use: { s: [[0.5, -1], "stand"], p: [[0.5, 1], "stand"] } },
    range:       { name: "Cooking Range", spr: "range", fw: 1, fh: 1, use: { s: [[0, 1], "stand"] } },
    dinette:     { name: "Dining Corner", spr: "dinette", fw: 2, fh: 2, cost: 400, rooms: ["canteen"], seats: [[0.2, 0.9], [0.5, 0.9], [0.8, 0.9]], seatPx: [[-11, -78], [7, -69], [25, -60]], platePx: [[-35, -72], [-17, -63], [1, -54]], front: true, info: "Three more seats for hungry people." },
    cakes:       { name: "Cake Cabinet", spr: "cakes", fw: 1, fh: 1, cost: 550, rooms: ["canteen"], sweet: true, info: "Nobody can walk past it: every meal brings in a bit more." },
    // the training room
    board:       { name: "Blackboard", spr: "board", fw: 2, fh: 1, use: { s: [[0.5, 1], "stand"] } },
    schoolchair: { name: "School Chair", spr: "schoolchair", fw: 1, fh: 1, cost: 60, rooms: ["training"], seats: [[0.5, 0.5]], seatPx: [[-2, -29]], info: "One more place for a student." },
    skeleton:    { name: "Party Skeleton", spr: "skeleton", fw: 1, fh: 1, cost: 250, rooms: ["training", "exam", "xray", "staff"], smart: true, info: "Every bone has a label. Lessons and diagnoses get a little better." },
    arcade:      { name: "Arcade Machine", spr: "arcade", fw: 1, fh: 1, cost: 600, rooms: ["staff"], perk: true, info: "Staff recover faster – unless they are losing." },
  };
  D.CORRIDOR = ["reception", "bench", "drinks", "snacks", "cooler", "plant", "bin", "magazines", "radiator", "gel", "aquarium", "jukebox", "statue", "extinguisher"];
  // extra furniture for the rooms (decoration from the hall can go into rooms too)
  D.EQUIP = ["cabinet", "bookshelf", "screen", "basin", "medcab", "armchair", "sofa", "table", "coffee", "arcade", "tv", "cubicle", "handbasin", "bed", "drip", "anaesth", "scrub", "trolley", "dinette", "cakes", "schoolchair", "skeleton"];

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
                items: ["counter", "medcab"], main: "counter", need: ["counter"], info: "Pills, syrups and drops for all the simple ailments." },
    psych:    { name: "Psychiatry", short: "Psychiatry", cost: 4000, w: 5, h: 4, staff: "doctor", psych: true, kind: "cure", floor: 3, wall: "#ead6e4", time: 8,
                items: ["chaise", "armchair", "bookshelf"], main: "chaise", need: ["chaise", "armchair"], info: "Talks people out of strange ideas. Needs a doctor trained in psychiatry." },
    sunlamp:  { name: "Sunlamp Studio", short: "Sunlamp", cost: 5000, w: 5, h: 5, staff: "doctor", kind: "cure", floor: 2, wall: "#fbeec4", time: 6, machine: true,
                items: ["sunlamp", "cabinet"], main: "sunlamp", need: ["sunlamp"], info: "Blasts away personal rain clouds with pure sunshine." },
    shrinker: { name: "Snoot Shrinker", short: "Snoot Shrinker", cost: 6500, w: 5, h: 5, staff: "doctor", kind: "cure", floor: 1, wall: "#d6eef0", time: 6, machine: true,
                items: ["shrinker", "cabinet"], main: "shrinker", need: ["shrinker"], info: "Squeezes oversized noses back to normal. Mostly painless." },
    toilets:  { name: "Toilets", short: "Toilets", cost: 1500, w: 3, h: 4, kind: "need", multi: "cubicle", floor: 4, wall: "#d8f0e6", time: 3,
                items: ["cubicle*", "handbasin"], main: "cubicle", need: ["cubicle", "cubicle", "handbasin"], info: "Everybody has to go sometime." },
    staff:    { name: "Staff Room", short: "Staff Room", cost: 2000, w: 4, h: 4, kind: "rest", floor: 3, wall: "#f0dccc", time: 0,
                items: ["sofa", "coffee", "table"], main: "sofa", need: ["sofa"], info: "Tired staff put their feet up here." },
    research: { name: "Research Lab", short: "Research", cost: 5000, w: 4, h: 4, staff: "doctor", kind: "research", floor: 2, wall: "#dfe6cf", time: 0,
                items: ["gpdesk", "bookshelf", "cabinet"], main: "gpdesk", need: ["gpdesk", "bookshelf"], info: "A doctor works out new rooms and better treatments here. The cleverer the doctor, the faster it goes." },
    xray:     { name: "Bone-o-Rama", short: "Bone-o-Rama", cost: 4500, w: 5, h: 5, staff: "doctor", kind: "diag", diag: 0.45, floor: 1, wall: "#d2e4d8", time: 5, machine: true,
                items: ["xray", "cabinet"], main: "xray", need: ["xray"], info: "Lets the bones do the talking – and the dancing. A good step towards the diagnosis." },
    cardio:   { name: "Heart-o-Meter", short: "Heart-o-Meter", cost: 3200, w: 5, h: 5, staff: "doctor", kind: "diag", diag: 0.38, floor: 1, wall: "#f4d9d6", time: 5, machine: true,
                items: ["treadmill", "cabinet"], main: "treadmill", need: ["treadmill"], info: "Runs patients until the big heart has an opinion. Helps the diagnosis." },
    toaster:  { name: "Thaw-o-Matic", short: "Thaw-o-Matic", cost: 5200, w: 5, h: 5, staff: "nurse", kind: "cure", floor: 2, wall: "#f6dfc0", time: 6, machine: true,
                items: ["toaster", "basin"], main: "toaster", need: ["toaster"], info: "Frozen patients go in at the top and pop out golden brown." },
    spa:      { name: "Bubble Spa", short: "Bubble Spa", cost: 4200, w: 5, h: 5, staff: "nurse", kind: "cure", floor: 4, wall: "#cfeaf0", time: 6, machine: true,
                items: ["bath", "screen"], main: "bath", need: ["bath"], info: "A hot tub, a lot of foam and one duck. Soaks away smells and rust." },
    washer:   { name: "Spin Doctor", short: "Spin Doctor", cost: 5600, w: 5, h: 5, staff: "doctor", kind: "cure", floor: 4, wall: "#dfe7f4", time: 6, machine: true,
                items: ["washer", "cabinet"], main: "washer", need: ["washer"], info: "Sixty degrees, 1200 turns a minute. Whoever is dizzy gets spun the other way." },
    magnet:   { name: "Gravity Lab", short: "Gravity Lab", cost: 7000, w: 5, h: 5, staff: "doctor", kind: "cure", floor: 1, wall: "#e6d6d6", time: 7, machine: true,
                items: ["magnet", "bookshelf"], main: "magnet", need: ["magnet"], info: "Brings floating patients back down to earth. Please leave spoons outside." },
    painter:  { name: "Repaint Shop", short: "Repaint Shop", cost: 6200, w: 5, h: 5, staff: "nurse", kind: "cure", floor: 1, wall: "#e2dcf6", time: 7, machine: true,
                items: ["painter", "basin"], main: "painter", need: ["painter"], info: "Two robot arms and five pots of paint give patients their colours back." },
    ward:     { name: "Ward", short: "Ward", cost: 3800, w: 6, h: 5, staff: "nurse", kind: "ward", multi: "bed", floor: 1, wall: "#dcecf6", time: 26,
                items: ["nursedesk", "bed*"], main: "bed", need: ["nursedesk", "bed", "bed"], info: "Patients rest in bed here before an operation. A nurse looks after them. Add beds for more patients." },
    theatre:  { name: "Operating Theatre", short: "Op. Theatre", cost: 9500, w: 5, h: 6, staff: "doctor", surgeon: true, staffN: 2, kind: "cure", floor: 4, wall: "#c4e6de", time: 11, machine: true,
                items: ["optable", "scrub", "trolley"], main: "optable", need: ["optable", "scrub"], info: "Takes out whatever should not be in there. Needs two surgeons at once, and a Ward for the patients to rest first." },
    canteen:  { name: "Cafeteria", short: "Cafeteria", cost: 3600, w: 6, h: 6, staff: "cook", kind: "food", floor: 2, wall: "#f8e3b8", time: 1.2,
                items: ["servery", "range", "dinette"], main: "servery", need: ["servery", "range", "dinette"], info: "Hot meals for hungry patients – and for staff on their break. Needs a cook." },
    training: { name: "Training Room", short: "Training", cost: 3000, w: 5, h: 5, staff: "doctor", teacher: true, kind: "class", floor: 3, wall: "#e9dfc0", time: 0,
                items: ["board", "schoolchair*"], main: "board", need: ["board", "schoolchair", "schoolchair"], info: "A consultant teaches doctors and nurses here, free of charge. Send students with \"Class\" in their window." },
  };
  D.ROOM_ORDER = ["gp", "exam", "cardio", "xray", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toaster", "spa", "washer", "magnet", "painter", "ward", "theatre", "toilets", "staff", "canteen", "training", "research"];
  // research points a room needs before it can be built (where a level keeps it locked)
  D.RESEARCH = { scope: 18, sunlamp: 22, shrinker: 26, psych: 16, toaster: 18, spa: 14, washer: 22, magnet: 28, painter: 24, xray: 16, cardio: 14, theatre: 30 };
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
    permafrost:{ name: "Permafrost", cure: "toaster", fee: 1300, diff: 0.4, fx: "ice",
                 text: "Frozen solid since the winter before last. Conversations are chilly, handshakes are permanent." },
    coldfeet:  { name: "Cold Feet", cure: "toaster", fee: 1100, diff: 0.35, fx: "frost",
                 text: "Changes their mind at every door. The socks have icicles, and so have the slippers." },
    floating:  { name: "Floating Fever", cure: "magnet", fee: 1600, diff: 0.45, fx: "float",
                 text: "Lighter than air since the soufflé on Sunday. Please hold on to the string." },
    topsy:     { name: "Topsy-Turvy", cure: "magnet", fee: 1700, diff: 0.5, fx: "topsy",
                 text: "Up is down and down is up. Reads the newspaper perfectly well, but only the bottom half." },
    dizzy:     { name: "Dizzy Spells", cure: "washer", fee: 1250, diff: 0.4, fx: "dizzy",
                 text: "Somebody spelled D-I-Z-Z-Y wrong once, and the room has been going round ever since." },
    glitter:   { name: "Glitter Rash", cure: "washer", fee: 1150, diff: 0.35, fx: "glitter",
                 text: "It gets everywhere and never comes off. The whole family has it by now, and the dog." },
    mono:      { name: "Monochrome", cure: "painter", fee: 1500, diff: 0.4, fx: "gray",
                 text: "All the colour has drained away, like in a very old film. Even the jokes are dry." },
    zebra:     { name: "Zebra Crossing", cure: "painter", fee: 1450, diff: 0.4, fx: "stripes",
                 text: "Fell asleep on a freshly painted road. Cars now stop whenever the patient lies down." },
    cabbage:   { name: "Cabbage Aura", cure: "spa", fee: 1050, diff: 0.3, fx: "stink",
                 text: "Surrounded by a warm green smell that arrives first and leaves last." },
    rusty:     { name: "Rusty Joints", cure: "spa", fee: 1200, diff: 0.4, fx: "rust",
                 text: "Squeaks like a garden gate. Was left out in the rain by a careless aunt." },
    heartbreak:{ name: "Broken Heart", cure: "theatre", op: true, fee: 3200, diff: 0.5, fx: "broken",
                 text: "Snapped clean in two at the village dance. Glue, a clamp and a sad song will fix it." },
    alarmclock:{ name: "Swallowed Alarm Clock", cure: "theatre", op: true, fee: 2800, diff: 0.35, fx: "clock",
                 text: "Ticks quietly all day and rings at six sharp. The snooze button is hard to reach." },
    butterflies:{ name: "Butterflies in the Stomach", cure: "theatre", op: true, fee: 3000, diff: 0.45, fx: "bfly",
                 text: "It started as a flutter before the exam. Now there are eleven, and one of them is a moth." },
    monday:    { name: "Monday-itis", cure: "psych", fee: 950, diff: 0.4, fx: "monday",
                 text: "It is always Monday, and it is always raining. Coffee helps until about ten." },
    royal:     { name: "Royal Delusion", cure: "psych", fee: 1300, diff: 0.5, fx: "crown",
                 text: "Is quite sure to own the building and would like everybody to kneel. Waves a lot." },
    chicken:   { name: "Chicken-itis", cure: "psych", fee: 1150, diff: 0.45, fx: "chicken",
                 text: "Pecks at the floor and guards an egg. The family has not said anything – they need the eggs." },
    sniffles:  { name: "Sniffle Storm", cure: "pharmacy", fee: 600, diff: 0.25, fx: "sniff",
                 text: "Gale-force sneezing with a chance of drizzle. Hold on to your hat and stand upwind." },
    hiccups:   { name: "Hiccups de Luxe", cure: "pharmacy", fee: 620, diff: 0.3, fx: "hiccup",
                 text: "Every ten seconds, a foot off the ground. The neighbours below have moved out." },
    yodel:     { name: "Yodelitis", cure: "pharmacy", fee: 750, diff: 0.35, fx: "yodel",
                 text: "Answers every question from the top of a mountain. The echo comes free of charge." },
  };
  // ailments that can spread from patient to patient
  D.CATCHING = ["polkapox", "echoears", "statichair", "grumble", "sniffles", "hiccups", "glitter", "yodel"];

  /* ---------- staff ---------- */
  D.STAFF = {
    doctor:       { name: "Doctor", sprites: ["doc1", "doc2", "doc3", "doc4"], wage: [900, 2300], speed: 2.2 },
    nurse:        { name: "Nurse", sprites: ["nurse1", "nurse2", "nurse3", "nurse4"], wage: [600, 1100], speed: 2.2 },
    handyman:     { name: "Handyman", sprites: ["handy", "handy2"], wage: [450, 600], speed: 2.0 },
    cook:         { name: "Cook", sprites: ["cook1", "cook2"], wage: [450, 700], speed: 2.0 },
    receptionist: { name: "Receptionist", sprites: ["recep", "recep2"], wage: [400, 550], speed: 2.0 },
  };
  // first names follow the figure: women get women's names, men get men's names
  D.FIRST_F = ["Ada", "Cora", "Edna", "Gwen", "Iris", "Kitty", "Mabel", "Olive", "Queenie", "Sybil", "Ursula", "Winnie", "Yolanda", "Dot", "Hattie", "Peggy", "Rosalind", "Bunty"];
  D.FIRST_M = ["Basil", "Dexter", "Felix", "Hector", "Jasper", "Lionel", "Nigel", "Percy", "Rupert", "Theo", "Vernon", "Xander", "Zeb", "Cyril", "Monty", "Reggie", "Wilf", "Ambrose"];
  D.FEMALE = { doc2: 1, doc4: 1, nurse1: 1, nurse3: 1, recep: 1, handy2: 1, pat1: 1, pat3: 1, pat5: 1, pat6: 1, pat8: 1, pat10: 1, pat11: 1, pat13: 1, cook2: 1, surg2: 1 };
  D.LAST = ["Pockett", "Fumble", "Bandage", "Snodgrass", "Wobble", "Pillbury", "Plaster", "Sneezby", "Quill", "Murmur", "Splint", "Pottle", "Hiccup", "Bramble", "Tweedle", "Gauze", "Muddle", "Crumpet", "Fizzwick", "Noodle"];
  D.PATIENT_SPRITES = ["pat0", "pat1", "pat2", "pat3", "pat4", "pat5", "pat6", "pat7", "pat8", "pat9", "pat10", "pat11", "pat12", "pat13", "pat14", "pat15"];

  /* ---------- the levels ----------
     rooms: what can be built; locked: rooms that need research first; events: how often (in days) things happen, 0 = never;
     maxCollapse: the hospital closes when more patients than this collapse */
  D.LEVELS = [
    { name: "Little Mumbling", money: 50000, rep: 300, months: 12, loanMax: 30000, maxCollapse: 30,
      map: { W: 34, H: 28, b: [5, 5, 24, 18], door: 16 },
      goals: { cured: 130, rep: 600, money: 110000 },
      rooms: ["gp", "exam", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toilets", "staff", "canteen"], locked: [],
      diseases: ["raincloud", "bulbnose", "polkapox", "echoears", "jellyknees", "statichair", "disco", "mirror", "sniffles", "hiccups"],
      // the day each ailment first turns up: the simple ones first, the ones that need special rooms later
      unlock: { polkapox: 0, echoears: 0, sniffles: 4, jellyknees: 8, statichair: 14, hiccups: 19, disco: 24, mirror: 34, raincloud: 44, bulbnose: 60 },
      events: { emergency: 75, vip: 110, epidemic: 0, quake: 0, demands: false },
      intro: "Welcome to Little Mumbling Cottage Hospital! The village is full of strange ailments and the old manor stands empty. Build a reception and a GP's office first, hire a receptionist and a doctor – then the patients can come." },
    { name: "Upper Wobbling", money: 45000, rep: 300, months: 12, loanMax: 40000, maxCollapse: 25,
      map: { W: 44, H: 33, b: [5, 5, 34, 22], door: 21 },
      goals: { cured: 180, rep: 650, money: 120000 },
      rooms: ["gp", "exam", "cardio", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toaster", "toilets", "staff", "canteen", "research"], locked: ["scope", "sunlamp"],
      diseases: ["raincloud", "bulbnose", "polkapox", "echoears", "jellyknees", "statichair", "disco", "mirror", "grumble", "teaspoon", "foggy", "sniffles", "coldfeet", "permafrost", "monday"],
      unlock: { polkapox: 0, grumble: 0, sniffles: 3, echoears: 6, jellyknees: 12, disco: 20, statichair: 26, coldfeet: 30, teaspoon: 34, bulbnose: 44, mirror: 52, permafrost: 58, raincloud: 64, monday: 72, foggy: 80 },
      events: { emergency: 50, vip: 95, epidemic: 85, quake: 0, demands: true },
      intro: "The cottage hospital did so well that the trustees bought the old spa hotel in Upper Wobbling. It is bigger, the villagers are odder, and the Brain-o-Scope and the Sunlamp have to be worked out in a Research Lab first. Watch out for catching ailments – the health inspector is never far away." },
    { name: "Muddlecombe", money: 40000, rep: 250, months: 15, loanMax: 50000, maxCollapse: 20,
      map: { W: 50, H: 39, b: [5, 5, 40, 28], door: 24 },
      goals: { cured: 260, rep: 700, money: 150000 },
      rooms: ["gp", "exam", "xray", "cardio", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "spa", "ward", "theatre", "toilets", "staff", "canteen", "research"], locked: ["scope", "psych", "sunlamp", "shrinker"],
      diseases: ["raincloud", "bulbnose", "polkapox", "echoears", "jellyknees", "statichair", "disco", "mirror", "grumble", "teaspoon", "foggy", "honker", "hiccups", "cabbage", "alarmclock", "royal"],
      unlock: { polkapox: 0, grumble: 0, echoears: 0, hiccups: 4, statichair: 8, jellyknees: 14, disco: 22, teaspoon: 28, cabbage: 33, mirror: 40, foggy: 50, raincloud: 58, bulbnose: 70, alarmclock: 76, honker: 84, royal: 94 },
      events: { emergency: 40, vip: 80, epidemic: 70, quake: 95, demands: true },
      intro: "Muddlecombe sits on a wobbly bit of the map: the ground shakes now and then, and machines that are already worn can blow up. Everything special has to be researched. The town is large, impatient and expects the best hospital in the county." },
    { name: "Swaying Willows", money: 45000, rep: 300, months: 15, loanMax: 60000, maxCollapse: 20,
      map: { W: 56, H: 42, b: [5, 5, 46, 31], door: 27 },
      goals: { cured: 340, rep: 700, money: 160000 },
      rooms: ["gp", "exam", "xray", "cardio", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toaster", "spa", "washer", "ward", "theatre", "toilets", "staff", "canteen", "training", "research"], locked: ["scope", "washer", "theatre"],
      diseases: ["polkapox", "jellyknees", "statichair", "disco", "mirror", "raincloud", "honker", "sniffles", "yodel", "dizzy", "glitter", "rusty", "cabbage", "coldfeet", "heartbreak", "alarmclock", "chicken"],
      rate: 1.05, crowd: 50,
      unlock: { polkapox: 0, sniffles: 0, jellyknees: 5, yodel: 9, statichair: 14, disco: 20, cabbage: 26, chicken: 32, coldfeet: 38, dizzy: 46, raincloud: 52, alarmclock: 60, glitter: 66, mirror: 72, heartbreak: 80, honker: 88, rusty: 96 },
      events: { emergency: 40, vip: 80, epidemic: 65, quake: 0, demands: true },
      intro: "Swaying Willows has a fairground, a dance hall and a great deal of glitter. Good doctors are hard to find here, so train your own: a consultant in the Training Room teaches juniors, psychiatry and surgery included. You will need surgeons sooner than you think." },
    { name: "Upsidedown Bay", money: 42000, rep: 250, months: 16, loanMax: 60000, maxCollapse: 18,
      map: { W: 58, H: 44, b: [5, 5, 48, 33], door: 28 },
      goals: { cured: 370, rep: 720, money: 170000 },
      rooms: ["gp", "exam", "xray", "cardio", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toaster", "spa", "washer", "magnet", "ward", "theatre", "toilets", "staff", "canteen", "training", "research"], locked: ["scope", "sunlamp", "magnet", "washer"],
      diseases: ["polkapox", "echoears", "grumble", "hiccups", "teaspoon", "foggy", "bulbnose", "floating", "topsy", "dizzy", "permafrost", "rusty", "butterflies", "alarmclock", "royal", "monday", "yodel"],
      rate: 1.1, crowd: 55,
      unlock: { polkapox: 0, hiccups: 0, grumble: 4, yodel: 8, echoears: 12, monday: 18, teaspoon: 26, rusty: 32, permafrost: 38, floating: 46, foggy: 54, butterflies: 60, dizzy: 68, bulbnose: 74, topsy: 82, royal: 88, alarmclock: 96 },
      events: { emergency: 38, vip: 75, epidemic: 65, quake: 85, demands: true },
      intro: "Something is wrong with the gravity in Upsidedown Bay. Half the patients float, the other half walk on their heads, and the ground trembles every spring. A Gravity Lab has to be researched – until then, please tie the patients down." },
    { name: "Greywash-on-Sea", money: 40000, rep: 250, months: 17, loanMax: 70000, maxCollapse: 18,
      map: { W: 60, H: 46, b: [5, 5, 50, 35], door: 29 },
      goals: { cured: 400, rep: 740, money: 180000 },
      rooms: ["gp", "exam", "xray", "cardio", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toaster", "spa", "washer", "magnet", "painter", "ward", "theatre", "toilets", "staff", "canteen", "training", "research"], locked: ["xray", "psych", "painter", "toaster", "theatre", "magnet"],
      diseases: ["sniffles", "jellyknees", "grumble", "statichair", "mirror", "raincloud", "foggy", "honker", "mono", "zebra", "coldfeet", "permafrost", "cabbage", "glitter", "monday", "chicken", "heartbreak", "butterflies", "floating"],
      rate: 1.15, crowd: 60,
      unlock: { sniffles: 0, grumble: 0, jellyknees: 4, statichair: 9, cabbage: 15, glitter: 21, raincloud: 28, monday: 34, mono: 42, coldfeet: 48, mirror: 54, chicken: 60, heartbreak: 66, zebra: 72, foggy: 78, permafrost: 84, honker: 90, butterflies: 96, floating: 104 },
      events: { emergency: 35, vip: 70, epidemic: 55, quake: 90, demands: true },
      intro: "It has been raining in Greywash-on-Sea since 1974, and by now the colour is washing out of the people. The Repaint Shop would help, but nobody here has invented it yet. Almost nothing is known in this town, so send your brightest heads to the Research Lab." },
    { name: "Grand Mumbling", money: 60000, rep: 250, months: 24, loanMax: 100000, maxCollapse: 16,
      map: { W: 72, H: 54, b: [5, 5, 62, 43], door: 35 },
      goals: { cured: 500, rep: 750, money: 220000 },
      rooms: ["gp", "exam", "xray", "cardio", "scope", "pharmacy", "psych", "sunlamp", "shrinker", "toaster", "spa", "washer", "magnet", "painter", "ward", "theatre", "toilets", "staff", "canteen", "training", "research"], locked: ["scope", "sunlamp", "shrinker", "washer", "painter"],
      diseases: Object.keys(D.DISEASES), rate: 1.3, crowd: 80,
      unlock: { polkapox: 0, sniffles: 0, echoears: 2, hiccups: 5, grumble: 8, jellyknees: 11, statichair: 14, yodel: 17, disco: 20, teaspoon: 24, cabbage: 28, coldfeet: 32, monday: 36, mirror: 40, alarmclock: 44, permafrost: 48, royal: 52, rusty: 56, chicken: 60, raincloud: 64, heartbreak: 68, floating: 72, foggy: 76, bulbnose: 80, dizzy: 84, butterflies: 88, topsy: 92, mono: 96, glitter: 100, honker: 104, zebra: 108 },
      events: { emergency: 30, vip: 60, epidemic: 50, quake: 75, demands: true },
      intro: "The big city at last. Grand Mumbling has every ailment there is, an ambitious mayor, nervous ground and very little patience. Everything you have learned is needed here – and everybody who is anybody will come to look." },
  ];
  // the sandbox: what the player can choose (index into each list)
  D.SANDBOX = {
    sizes: [
      { name: "Small", map: { W: 34, H: 28, b: [5, 5, 24, 18], door: 16 }, crowd: 40 },
      { name: "Medium", map: { W: 40, H: 32, b: [5, 5, 30, 21], door: 19 }, crowd: 50 },
      { name: "Large", map: { W: 44, H: 36, b: [5, 5, 34, 25], door: 21 }, crowd: 60 },
      { name: "Huge", map: { W: 52, H: 42, b: [5, 5, 42, 31], door: 25 }, crowd: 75 },
      { name: "Giant", map: { W: 64, H: 49, b: [5, 5, 54, 38], door: 31 }, crowd: 90 },
      { name: "Colossal", map: { W: 78, H: 58, b: [5, 5, 68, 47], door: 38 }, crowd: 110 },
    ],
    money: [25000, 50000, 100000, 250000, 1000000],
    rep: [100, 300, 500, 800],
    rate: [0.6, 1, 1.5, 2.2],
    often: { emergency: [0, 90, 50, 28], vip: [0, 150, 90, 50], epidemic: [0, 120, 75, 40], quake: [0, 150, 95, 55] },
    unlock: { polkapox: 0, echoears: 0, sniffles: 3, grumble: 6, hiccups: 9, jellyknees: 12, yodel: 15, statichair: 18, disco: 24, cabbage: 28, teaspoon: 32, coldfeet: 36, mirror: 40, alarmclock: 44, monday: 47, foggy: 50, permafrost: 54, raincloud: 58, royal: 61, dizzy: 64, bulbnose: 68, floating: 71, heartbreak: 74, glitter: 77, honker: 80, mono: 83, chicken: 86, rusty: 89, butterflies: 92, topsy: 95, zebra: 98 },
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
    surgeons: "Two surgeons to the theatre, please. Two. Not one.",
    hungry: "The cafeteria is open. The soup is brave today.",
    award: "Ladies and gentlemen, the awards of the year.",
  };
})(window.XA);
