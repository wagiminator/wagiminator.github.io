// Game data: eras and reserves, the animals' records, missions, weapons, equipment, ranks.
// Money is in credits (Cr). Weights in kg.

export const AGENCY = "Tempora Expeditions";

// ---------- eras and reserves ----------
export const ERAS = [
  { id: "cretaceous", name: "Late Cretaceous", license: 0, reserves: ["hellcreek", "dinopark", "kemkem"] },
  { id: "jurassic", name: "Late Jurassic", license: 60000, reserves: ["morrison", "archipelago"] },
  { id: "triassic", name: "Late Triassic", license: 80000, reserves: ["petrified", "germanic"] },
  { id: "permian", name: "Permian", license: 100000, reserves: ["redbeds", "karoo"] },
  { id: "iceage", name: "Ice Age", license: 120000, reserves: ["steppe", "taiga"] },
];
export const RESERVES = {
  hellcreek: { name: "Hell Creek", era: "cretaceous", age: "66 million years ago · Maastrichtian · Montana", ready: true, license: 0,
    text: "A warm river plain on the shore of the inland sea: araucarias and podocarps, fern meadows, horsetails and cycads along the water, the first flowering plants. Home of the last great dinosaurs." },
  dinopark: { name: "Dinosaur Park", era: "cretaceous", age: "76 million years ago · Campanian · Alberta", ready: false, license: 25000, text: "Coastal floodplain with swamp cypresses." },
  kemkem: { name: "Kem Kem", era: "cretaceous", age: "97 million years ago · Cenomanian · Morocco", ready: false, license: 40000, text: "A vast river delta in the African heat." },
  morrison: { name: "Morrison Plain", era: "jurassic", age: "150 million years ago", ready: false, license: 0 },
  archipelago: { name: "European Archipelago", era: "jurassic", age: "154 million years ago", ready: false, license: 30000 },
  petrified: { name: "Petrified Forest", era: "triassic", age: "215 million years ago", ready: false, license: 0 },
  germanic: { name: "Germanic Basin", era: "triassic", age: "210 million years ago", ready: false, license: 30000 },
  redbeds: { name: "Red Beds of Texas", era: "permian", age: "285 million years ago", ready: false, license: 0 },
  karoo: { name: "Karoo", era: "permian", age: "260 million years ago", ready: false, license: 30000 },
  steppe: { name: "Mammoth Steppe", era: "iceage", age: "40,000 years ago", ready: false, license: 0 },
  taiga: { name: "Taiga and Caves", era: "iceage", age: "30,000 years ago", ready: false, license: 30000 },
};

// ---------- animals: records for the archive, trophies and fines ----------
// size: individuals vary from about 85 to 115 % of the listed length. value: what the agency pays for a trophy.
export const FAUNA = {
  edmonto: { name: "Edmontosaurus", sci: "Edmontosaurus annectens", length: 10, mass: 4200, value: 1200, trophy: "length",
    role: "Herd animal · flees", danger: 1,
    facts: ["A duck-billed hadrosaur of up to 12 m, one of the most common large animals of Hell Creek.", "Walked on all fours, but ran on its hind legs.", "Hundreds of cheek teeth in grinding batteries chewed tough horsetails and conifers.", "Skin impressions and even a fleshy comb on the head are known from 'mummified' finds."] },
  trike: { name: "Triceratops", sci: "Triceratops horridus", length: 8.5, mass: 6500, value: 2500, trophy: "horn", hornLen: 1.0,
    role: "Herd animal · defends itself", danger: 2,
    facts: ["Up to 9 m long with a skull of up to 2.5 m – one of the largest skulls of any land animal.", "The brow horns reached about a metre; healed wounds show fights with rivals and with T. rex.", "Fed on low plants with a sharp beak and shearing teeth.", "Lived in Hell Creek until the very end of the Cretaceous."] },
  pachy: { name: "Pachycephalosaurus", sci: "Pachycephalosaurus wyomingensis", length: 4.5, mass: 450, value: 1500, trophy: "dome", domeCm: 25,
    role: "Small groups · rams when cornered", danger: 1,
    facts: ["A two-legged plant-eater of about 4.5 m with a skull roof up to 25 cm thick.", "Whether the domes were used for head-butting is still debated; healed injuries suggest flank blows.", "Ringed with bony knobs and short spikes on the snout and the back of the head.", "Known mostly from skulls – its body is reconstructed from relatives."] },
  ankylo: { name: "Ankylosaurus", sci: "Ankylosaurus magniventris", length: 6.5, mass: 6000, value: 4000, trophy: "club", clubCm: 60,
    role: "Solitary · armoured · tail club", danger: 2,
    facts: ["About 6–8 m long and 1.5 m wide, covered in bony plates (osteoderms) fused into its skin.", "The tail ended in a heavy bony club that could break bones.", "Even its eyelids carried bony armour.", "Its belly was not armoured – a hunter's chance, and a T. rex's."] },
  rex: { name: "Tyrannosaurus", sci: "Tyrannosaurus rex", length: 12.3, mass: 8400, value: 9000, trophy: "length",
    role: "Apex predator · hunts you", danger: 3,
    facts: ["Up to 12.3 m long ('Sue') and 8–9 t heavy, with a bite force of more than 30,000 N.", "Its teeth reached 30 cm including the root.", "Binocular vision and a very large sense of smell.", "Probably could not truly run – but walked fast enough to catch a human."] },
};

// ---------- weapons ----------
export const WEAPONS = {
  rifle: { name: ".375 Bolt-action Rifle", short: ".375 RIFLE", price: 0, weight: 4.4, kind: "rifle", mag: 5, reserve: 25, damage: 100, reload: 2.6, cycle: 1.0, scope: true, spread: 0.0012, hip: 0.02, noise: 700, rank: 0,
    text: "The agency's loan rifle. Scope, five rounds, enough for anything but the largest animals." },
  double: { name: ".577 Double Rifle", short: ".577 DOUBLE", price: 9000, weight: 5.6, kind: "rifle", mag: 2, reserve: 16, damage: 190, reload: 3.0, cycle: 0.35, scope: false, spread: 0.004, hip: 0.025, noise: 900, rank: 1,
    text: "A big-game double rifle for close, dangerous work: two fast shots that stop a charging Triceratops. Open sights only." },
  tranq: { name: "Dart Rifle", short: "DART RIFLE", price: 3500, weight: 3.2, kind: "dart", mag: 1, reserve: 12, damage: 0, reload: 1.8, cycle: 0.6, scope: true, spread: 0.002, hip: 0.025, noise: 25, rank: 0, speed: 125,
    text: "Quiet CO₂ dart projector for live capture and samples, sighted in at 30 m. Darts fly slowly – hold higher beyond 40 m and lead moving animals. Big animals need several darts; too many kill." },
  camera: { name: "Wildlife Camera", short: "CAMERA", price: 0, weight: 2.2, kind: "camera", mag: 99, reserve: 0, damage: 0, reload: 0, cycle: 0.5, scope: false, noise: 6, rank: 0,
    text: "Telephoto camera for photo assignments. Right button zooms, left button takes the picture." },
};

// ---------- equipment ----------
// kind: "keep" stays after buying (levels for some), "use" is used up (bought in packs for one expedition each)
export const GEAR = {
  binoculars: { name: "Rangefinder Binoculars", price: 0, weight: 0.8, kind: "keep", key: "B", text: "8× view with distance read-out. Hold B." },
  scanner: { name: "Chronoscanner", price: 0, weight: 1.0, kind: "keep", levels: [{ range: 150, price: 0 }, { range: 300, price: 3000 }, { range: 500, price: 7000, size: true }],
    text: "Shows animals around you. Level 2 reaches farther, level 3 also measures size through the binoculars." },
  camo: { name: "Camouflage Suit", price: 1500, weight: 1.2, kind: "keep", text: "Cretaceous pattern. Animals see you at half the distance when you keep still." },
  scent: { name: "Cover Scent", price: 120, weight: 0.3, kind: "use", text: "Masks your smell for one expedition – noses downwind notice you at a third of the distance." },
  call_edmonto: { name: "Hadrosaur Call", price: 900, weight: 0.3, kind: "keep", call: "edmonto", key: "T", text: "Imitates a hadrosaur's call. Draws Edmontosaurus closer." },
  call_trike: { name: "Ceratopsian Call", price: 1100, weight: 0.3, kind: "keep", call: "trike", key: "T", text: "Imitates a Triceratops' grunt. Curious animals come to look." },
  call_rex: { name: "Distress Call", price: 2500, weight: 0.4, kind: "keep", call: "rex", key: "T", text: "The cry of a wounded hadrosaur. Draws predators – use with care." },
  stand: { name: "Portable Tree Stand", price: 2200, weight: 6.0, kind: "keep", key: "G", text: "A 4 m ladder stand. From above, animals smell you far less and see you less." },
  flare: { name: "Signal Flare", price: 150, weight: 0.5, kind: "use", key: "X", text: "Burning red light. Drives off predators near you for a short time." },
  medkit: { name: "Medical Kit", price: 200, weight: 0.7, kind: "use", key: "H", text: "Heals half of your health." },
  beacon: { name: "Anchor Beacon", price: 500, weight: 1.0, kind: "use", key: "Z", text: "Calls the time anchor to where you stand. It needs 60 seconds to arrive – and the hum draws attention." },
  pack: { name: "Backpack", price: 0, weight: 0, kind: "keep", levels: [{ cap: 12, price: 0 }, { cap: 18, price: 1800 }, { cap: 26, price: 4500 }], text: "How much you can carry into the past." },
};

// ---------- hunter's rank: by stars earned ----------
export const RANKS = [
  { name: "Apprentice", stars: 0 },
  { name: "Hunter", stars: 6 },
  { name: "Tracker", stars: 14 },
  { name: "Big-game Hunter", stars: 22 },
  { name: "Master of Time", stars: 30 },
];

// ---------- missions in Hell Creek ----------
// type: photo, kill, stalk, tranq, survive. target: species. Conditions:
//   minCount (animals in one picture), maxDist / minDist (m), minSize (relative size), zones (allowed hit zones)
// stars: 1 = done, 2 = clean (no misses, nothing wounded and escaped, nothing alerted for photo/stalk), 3 = within par time
export const MISSIONS = [
  { id: "hc1", reserve: "hellcreek", type: "photo", target: "edmonto", minCount: 3, maxDist: 150, reward: 800, par: 8,
    title: "First Light", brief: "Photograph an Edmontosaurus herd – at least three animals in one picture, closer than 150 m. Learn the wind and keep low." },
  { id: "hc2", reserve: "hellcreek", type: "kill", target: "edmonto", zones: ["head", "heart"], reward: 1800, par: 10,
    title: "Clean Kill", brief: "The scanner marks an old Edmontosaurus that will not survive the dry season. Take it with a head or heart shot." },
  { id: "hc3", reserve: "hellcreek", type: "stalk", target: "trike", maxDist: 40, reward: 1400, par: 10,
    title: "In Their Shadow", brief: "Get within 40 m of a Triceratops without any animal noticing you. The bulls are short-sighted, but their hearing is good." },
  { id: "hc4", reserve: "hellcreek", type: "kill", target: "trike", minSize: 1.05, reward: 4000, par: 14, unlockAfter: 3,
    title: "The Old Bull", brief: "A Triceratops bull of at least 105 % size is marked for the agency's museum. Measure before you shoot – a wounded bull charges." },
  { id: "hc5", reserve: "hellcreek", type: "tranq", target: "pachy", reward: 3000, par: 12, unlockAfter: 3, needs: "tranq",
    title: "Hard Heads", brief: "Dart a Pachycephalosaurus and take a tissue sample while it sleeps (hold E). One dart is enough – two may kill it." },
  { id: "hc6", reserve: "hellcreek", type: "kill", target: "edmonto", minDist: 200, reward: 3000, par: 12, unlockAfter: 3,
    title: "Long Shot", brief: "Take an Edmontosaurus from more than 200 m. The bullet drops – hold over at long range." },
  { id: "hc7", reserve: "hellcreek", type: "photo", target: "ankylo", maxDist: 25, reward: 2600, par: 12, unlockAfter: 6,
    title: "Living Fortress", brief: "Photograph an Ankylosaurus from less than 25 m. It does not run – it turns its tail club towards you." },
  { id: "hc8", reserve: "hellcreek", type: "kill", target: "ankylo", zones: ["head", "heart"], reward: 6000, par: 14, unlockAfter: 6,
    title: "Chink in the Armour", brief: "Take an Ankylosaurus. Its back stops most bullets – aim for the head or behind the shoulder, low." },
  { id: "hc9", reserve: "hellcreek", type: "kill", target: "rex", reward: 12000, par: 16, unlockAfter: 8,
    title: "Tyrant", brief: "A wounded Tyrannosaurus has attacked the research camp twice. End it. Bring the heavy rifle." },
  { id: "hc10", reserve: "hellcreek", type: "tranq", target: "rex", reward: 20000, par: 20, unlockAfter: 9, needs: "tranq",
    title: "The King Sleeps", brief: "The agency wants a blood sample from a living Tyrannosaurus. Four darts should put it down. Do not be there when it wakes." },
];

// species that appear in a reserve, and how many missions must be done before each shows up (the scanner 'discovers' it)
export const RESERVE_FAUNA = {
  hellcreek: [
    { sp: "edmonto", after: 0, herds: [[4, 7], [3, 6]] },
    { sp: "trike", after: 0, herds: [[3, 5], [2, 4]] },
    { sp: "pachy", after: 3, herds: [[2, 4]] },
    { sp: "ankylo", after: 6, herds: [[1, 1], [1, 1]] },
    { sp: "rex", after: 8, herds: [[1, 1]] },
  ],
};

export const RADIO = [
  { after: 0, from: AGENCY, text: "Welcome to Tempora Expeditions, hunter. Your licence covers Hell Creek, 66 million years before your time. Take an assignment at the map table, check your kit in the armoury and step into the time chamber. The anchor brings you back – walk into its light, or call it." },
  { after: 3, from: "Dr. Imani Okafor, field biology", text: "Our scanners have picked up Pachycephalosaurus near the river bend. We would love a tissue sample – the dart rifle is in the armoury." },
  { after: 6, from: "Dr. Imani Okafor, field biology", text: "Ankylosaurus! A lone animal moves along the forest edge. Please do not shoot it from behind – the back armour wastes bullets." },
  { after: 8, from: "Camp security", text: "A Tyrannosaurus has broken into the research camp twice. Its time is up anyway, the scanner says. We have a contract for you." },
  { after: 10, from: AGENCY, text: "Congratulations – every assignment in Hell Creek is done. The next reserves of the Cretaceous are being prepared. Until then: free hunt is open." },
];

export function rankOf(stars) { let r = RANKS[0], i = 0; RANKS.forEach((x, k) => { if (stars >= x.stars) { r = x; i = k; } }); return { ...r, index: i }; }
