/* DINO HAVEN: the park simulation – island, building, enclosures, dinosaurs, guests and money */
"use strict";

(function (XA) {
  const { U } = XA;
  let N = 48, NN = N * N;          // map size (the sandbox can make it bigger)
  const DAY = 20, MONTH_DAYS = 10, SEASON = 12;        // seconds per day, days per month, months per season

  /* ---------- data ---------- */
  // lv = campaign island on which it becomes available
  const SPECIES = {
    galli: { name: "Gallimimus", diet: "h", lv: 1, price: 2500, upkeep: 45, attr: 7, space: 16, group: [4, 8], forest: 0.3, speed: 2.4, strength: 3, darts: 1, info: "Fast, shy runner that lives in big flocks." },
    trike: { name: "Triceratops", diet: "h", lv: 1, price: 4000, upkeep: 80, attr: 10, space: 26, group: [2, 6], forest: 0.15, speed: 0.9, strength: 9, darts: 3, info: "Calm grazer that loves open meadows and a herd." },
    stego: { name: "Stegosaurus", diet: "h", lv: 1, price: 3500, upkeep: 70, attr: 9, space: 24, group: [2, 5], forest: 0.45, speed: 0.7, strength: 6, darts: 3, info: "Gentle giant that likes woodland around it." },
    iguano: { name: "Iguanodon", diet: "h", lv: 1, price: 3800, upkeep: 75, attr: 10, space: 22, group: [3, 6], forest: 0.35, speed: 1.0, strength: 7, darts: 2, info: "Sturdy grazer with a thumb spike like a dagger." },
    parasaur: { name: "Parasaurolophus", diet: "h", lv: 2, price: 3800, upkeep: 75, attr: 10, space: 22, group: [3, 7], forest: 0.4, speed: 1.0, strength: 5, darts: 2, info: "Sociable herbivore that calls with its hollow crest." },
    ankylo: { name: "Ankylosaurus", diet: "h", lv: 2, price: 5200, upkeep: 95, attr: 12, space: 24, group: [1, 3], forest: 0.3, speed: 0.6, strength: 15, darts: 4, info: "Armoured tank – its tail club smashes wooden fences." },
    pachy: { name: "Pachycephalosaurus", diet: "h", lv: 2, price: 3200, upkeep: 65, attr: 9, space: 16, group: [3, 6], forest: 0.45, speed: 1.7, strength: 6, darts: 1, info: "Dome-headed ram – rivals settle quarrels head first." },
    dilo: { name: "Dilophosaurus", diet: "c", lv: 3, price: 5500, upkeep: 105, attr: 13, space: 18, group: [2, 4], forest: 0.6, speed: 1.8, strength: 6, darts: 1, angry: 48, info: "Small crested hunter that loves dense forest." },
    raptor: { name: "Velociraptor", diet: "c", lv: 3, price: 6500, upkeep: 120, attr: 16, space: 16, group: [3, 5], forest: 0.5, speed: 2.2, strength: 7, darts: 1, angry: 38, info: "Clever pack hunter. Tests every fence." },
    carno: { name: "Carnotaurus", diet: "c", lv: 3, price: 7500, upkeep: 135, attr: 18, space: 22, group: [1, 2], forest: 0.25, speed: 2.3, strength: 10, darts: 2, angry: 45, info: "Horned sprinter with tiny arms and a short temper." },
    mosch: { name: "Moschops", diet: "h", lv: 4, price: 3000, upkeep: 60, attr: 9, space: 16, group: [3, 6], forest: 0.25, speed: 0.8, strength: 8, darts: 2, info: "Stocky Permian plant eater with a skull like a battering ram." },
    dimetro: { name: "Dimetrodon", diet: "c", lv: 4, price: 6200, upkeep: 110, attr: 15, space: 20, group: [1, 3], forest: 0.2, speed: 0.9, strength: 9, darts: 2, angry: 60, info: "Sail-backed Permian predator – older than any dinosaur." },
    scuto: { name: "Scutosaurus", diet: "h", lv: 4, price: 3600, upkeep: 65, attr: 10, space: 18, group: [2, 5], forest: 0.15, speed: 0.5, strength: 10, darts: 3, info: "Armoured Permian reptile – a barrel on four pillars." },
    estem: { name: "Estemmenosuchus", diet: "h", lv: 4, price: 4200, upkeep: 80, attr: 12, space: 20, group: [2, 4], forest: 0.35, speed: 0.8, strength: 10, darts: 3, info: "Permian heavyweight with a crown of bony horns." },
    gorgo: { name: "Gorgonopsid", diet: "c", lv: 4, price: 7000, upkeep: 125, attr: 17, space: 20, group: [1, 3], forest: 0.35, speed: 1.6, strength: 10, darts: 2, angry: 50, info: "Sabre-toothed hunter that ruled the Permian world." },
    brachio: { name: "Brachiosaurus", diet: "h", lv: 5, price: 20000, upkeep: 300, attr: 30, space: 60, group: [2, 4], forest: 0.5, speed: 0.6, strength: 30, darts: 6, info: "Gentle giant – guests see its head above the trees." },
    diplo: { name: "Diplodocus", diet: "h", lv: 5, price: 17000, upkeep: 260, attr: 27, space: 60, group: [2, 5], forest: 0.3, speed: 0.6, strength: 24, darts: 6, info: "Endless neck, endless tail – and it cracks like a whip." },
    amarga: { name: "Amargasaurus", diet: "h", lv: 5, price: 9500, upkeep: 160, attr: 20, space: 34, group: [2, 5], forest: 0.4, speed: 0.7, strength: 14, darts: 4, info: "Small long-neck with two rows of spines on its neck." },
    spino: { name: "Spinosaurus", diet: "c", lv: 6, price: 18000, upkeep: 280, attr: 31, space: 55, group: [1, 2], forest: 0.25, speed: 1.2, strength: 24, darts: 5, water: 1, info: "Huge sail-backed fish hunter – needs a lot of water." },
    deino: { name: "Deinocheirus", diet: "h", lv: 6, price: 9800, upkeep: 170, attr: 21, space: 32, group: [1, 3], forest: 0.45, speed: 0.9, strength: 14, darts: 3, water: 1, info: "Humpbacked duckbill with giant arms – loves open water." },
    allo: { name: "Allosaurus", diet: "c", lv: 6, price: 11500, upkeep: 195, attr: 25, space: 36, group: [1, 3], forest: 0.35, speed: 1.5, strength: 18, darts: 4, angry: 48, info: "Jurassic hunter with jaws like a hatchet." },
    rex: { name: "Tyrannosaurus", diet: "c", lv: 7, price: 16000, upkeep: 260, attr: 34, space: 50, group: [1, 1], forest: 0.2, speed: 1.3, strength: 26, darts: 5, info: "The star of every park – wants to live alone." },
    theri: { name: "Therizinosaurus", diet: "h", lv: 7, price: 13500, upkeep: 220, attr: 27, space: 36, group: [1, 2], forest: 0.6, speed: 0.8, strength: 22, darts: 5, info: "Gentle plant eater with the longest claws of all time." },
    giga: { name: "Giganotosaurus", diet: "c", lv: 8, price: 21000, upkeep: 310, attr: 37, space: 56, group: [1, 2], forest: 0.15, speed: 1.4, strength: 30, darts: 6, info: "Even longer than T. rex – the biggest hunter of the park." },
  };
  for (const k in SPECIES) SPECIES[k].scale = SPECIES[k].scale || 1;
  // build tools; n = footprint size, shop = guest need it serves, attr = attraction guests visit once
  const ITEMS = {
    path: { name: "Footpath", cost: 12, kind: "path", lv: 1, info: "Guests only walk on paths." },
    fence_w: { name: "Wooden Fence", cost: 25, kind: "fence", lv: 1, ft: 1, hp: 100, info: "Cheap fence for calm herbivores." },
    fence_s: { name: "Steel Fence", cost: 75, kind: "fence", lv: 3, ft: 2, hp: 320, armor: 0.3, info: "Electrified steel – holds back carnivores (weaker in storms)." },
    feed_h: { name: "Plant Feeder", cost: 400, kind: "obj", lv: 1, n: 1, spr: "feed_h", feeder: "h", upkeep: 5, info: "Holds 12 meals for herbivores. Rangers refill it." },
    feed_c: { name: "Meat Feeder", cost: 600, kind: "obj", lv: 3, n: 1, spr: "feed_c", feeder: "c", upkeep: 5, info: "Holds 12 meals for carnivores. Rangers refill it." },
    food: { name: "Burger Grill", cost: 1800, kind: "obj", lv: 1, n: 2, spr: "food", shop: "hunger", price: 8, upkeep: 30, litter: true, info: "Sells burgers – guests eat at the tables. Must touch a path.",
      stages: [{ spots: [[0.55, 1.78], [0.95, 1.8], [1.35, 1.8]], t: 2.5, pay: true }, { spots: [[1.62, 0.55], [1.72, 1.05], [1.45, 0.8], [1.66, 1.45]], t: 5 }] },
    drinks: { name: "Drinks Hut", cost: 1400, kind: "obj", lv: 1, n: 2, spr: "drinks", shop: "thirst", price: 5, upkeep: 25, litter: true, info: "Sells cold drinks. Must touch a path.",
      stages: [{ spots: [[0.5, 1.78], [0.9, 1.8], [1.3, 1.78]], t: 2.5, pay: true }] },
    icecream: { name: "Ice Cream Stand", cost: 1200, kind: "obj", lv: 2, n: 2, spr: "icecream", shop: "thirst", price: 4, joy: 6, upkeep: 20, litter: true, info: "Cools guests down and makes them happy. Must touch a path.",
      stages: [{ spots: [[0.6, 1.8], [1.0, 1.82], [1.4, 1.8]], t: 2.5, pay: true }, { spots: [[0.35, 1.25], [0.4, 0.8]], t: 4 }] },
    restaurant: { name: "Jungle Restaurant", cost: 6000, kind: "obj", lv: 5, n: 3, spr: "restaurant", shop: "hunger", price: 15, joy: 10, upkeep: 90, info: "Guests dine on the terrace – more money, happier guests. Must touch a path.",
      stages: [{ spots: [[0.7, 2.6], [1.1, 2.7], [1.5, 2.65], [0.6, 2.2], [1.05, 2.25]], t: 8, pay: true }] },
    toilet: { name: "Restrooms", cost: 900, kind: "obj", lv: 1, n: 2, spr: "toilet", shop: "bladder", price: 1, upkeep: 20, info: "Guests need them ($1). Must touch a path.",
      stages: [{ spots: [[0.55, 1.85], [1.3, 1.85]], t: 3, pay: true, hide: true }] },
    platform: { name: "Viewing Platform", cost: 1500, kind: "obj", lv: 1, n: 2, spr: "platform", attr: "view", price: 3, upkeep: 10, info: "Guests climb up for $3 and see dinosaurs far away. Must touch a path.",
      stages: [{ spots: [[0.45, 1.75]], t: 0.6 }, { spots: [[0.75, 0.7, 30], [1.25, 0.65, 30], [0.7, 1.2, 30], [1.25, 1.15, 30]], t: 6, pay: true, view: true, direct: true }] },
    playground: { name: "Playground", cost: 1600, kind: "obj", lv: 2, n: 2, spr: "playground", attr: "play", price: 2, joy: 10, kids: true, upkeep: 15, info: "Children love it ($2). Must touch a path.",
      stages: [{ spots: [[0.55, 1.5], [1.0, 1.55], [1.5, 1.45], [1.45, 0.95], [0.6, 1.1]], t: 7, pay: true }] },
    souvenir: { name: "Souvenir Shop", cost: 2500, kind: "obj", lv: 3, n: 2, spr: "souvenir", attr: "shop", price: 14, joy: 6, upkeep: 35, info: "Plush dinosaurs and T-shirts – good money. Must touch a path.",
      stages: [{ spots: [[0.5, 1.8], [0.9, 1.82], [1.3, 1.8]], t: 3.5, pay: true }] },
    museum: { name: "Fossil Exhibition", cost: 7000, kind: "obj", lv: 4, n: 3, spr: "museum", attr: "museum", price: 8, joy: 12, upkeep: 80, info: "Real fossils and a giant skeleton ($8). Must touch a path.",
      stages: [{ spots: [[1.5, 2.85], [1.2, 2.85], [1.8, 2.85]], t: 7, pay: true, hide: true }] },
    petting: { name: "Petting Zoo", cost: 5000, kind: "obj", lv: 5, n: 3, spr: "petting", attr: "petting", price: 5, joy: 11, kids: true, upkeep: 75, info: "Baby herbivores to stroke ($5). Must touch a path.",
      stages: [{ spots: [[0.45, 2.6]], t: 0.5 }, { spots: [[1.0, 2.0], [1.6, 1.9], [1.25, 1.45], [0.8, 1.5], [1.7, 1.3]], t: 7, pay: true, direct: true }] },
    adventure: { name: "Adventure Village", cost: 9000, kind: "obj", lv: 6, n: 3, spr: "adventure", attr: "adventure", price: 10, joy: 15, upkeep: 110, info: "Tree huts, rope bridges and a lookout ($10). Must touch a path.",
      stages: [{ spots: [[0.8, 2.75], [1.3, 2.8], [1.9, 2.7]], t: 1 }, { spots: [[1.2, 2.3], [1.7, 2.2], [1.0, 1.8]], t: 8, pay: true, hide: true }] },
    hatchery: { name: "Hatchery", cost: 5000, kind: "obj", lv: 1, n: 3, spr: "hatchery", attr: "tour", price: 6, joy: 9, upkeep: 75, info: "Needed to hatch dinosaurs. Guests visit it for $6 when it touches a path.",
      stages: [{ spots: [[1.5, 2.85], [1.25, 2.85], [1.75, 2.85]], t: 5, pay: true, hide: true }] },
    lab: { name: "Research Lab", cost: 6000, kind: "obj", lv: 1, n: 3, spr: "lab", upkeep: 100, info: "Sends fossil expeditions that raise the DNA of a species." },
    ranger_st: { name: "Ranger Station", cost: 3000, kind: "obj", lv: 1, n: 3, spr: "ranger_st", upkeep: 40, info: "Lets you hire rangers, cleaners and security." },
    vet: { name: "Vet Clinic", cost: 4000, kind: "obj", lv: 2, n: 2, spr: "vet", upkeep: 50, info: "Lets you hire vets who cure sick dinosaurs." },
    bench: { name: "Bench & Bin", cost: 90, kind: "obj", lv: 1, n: 1, spr: "bench", aura: 1, info: "Guests rest here and throw their litter into the bin." },
    fountain: { name: "Fountain", cost: 2200, kind: "obj", lv: 3, n: 2, spr: "fountain", aura: 3, upkeep: 10, info: "Guests nearby are much happier." },
    statue: { name: "T. rex Statue", cost: 3500, kind: "obj", lv: 6, n: 2, spr: "statue", aura: 4, upkeep: 5, info: "A landmark – guests nearby are much happier." },
    palm: { name: "Palm", cost: 60, kind: "deco", lv: 1, d: 1, info: "Plants make guests happy and give dinosaurs cover." },
    jungle: { name: "Jungle Tree", cost: 120, kind: "deco", lv: 1, d: 2, info: "Plants make guests happy and give dinosaurs cover." },
    araucaria: { name: "Araucaria", cost: 90, kind: "deco", lv: 1, d: 3, info: "Plants make guests happy and give dinosaurs cover." },
    fern: { name: "Giant Fern", cost: 30, kind: "deco", lv: 1, d: 4, info: "Plants make guests happy and give dinosaurs cover." },
    bush: { name: "Flower Bush", cost: 30, kind: "deco", lv: 1, d: 5, info: "Plants make guests happy and give dinosaurs a little cover." },
    rock: { name: "Boulder", cost: 50, kind: "deco", lv: 1, d: 6, info: "Decoration." },
    dig: { name: "Dig Water", cost: 40, kind: "terra", lv: 1, info: "Dinosaurs need water in their enclosure." },
    fill: { name: "Raise Land", cost: 60, kind: "terra", lv: 1, info: "Turns water into land." },
    demolish: { name: "Demolish", cost: 0, kind: "demolish", lv: 1, info: "Removes buildings, fences, paths and plants." },
    dart: { name: "Tranquilizer", cost: 100, kind: "dart", lv: 1, info: "Shoot escaped dinosaurs. Each dart costs $100." },
  };
  const STAFF = {
    ranger: { name: "Ranger", wage: 600, at: "ranger_st", spr: "ranger", info: "Refills feeders, repairs fences." },
    cleaner: { name: "Cleaner", wage: 400, at: "ranger_st", spr: "cleaner", info: "Picks up litter from the paths." },
    guard: { name: "Security", wage: 800, at: "ranger_st", spr: "ranger", info: "Darts escaped dinosaurs." },
    vet: { name: "Vet", wage: 900, at: "vet", spr: "vet", info: "Cures sick dinosaurs." },
  };
  // the campaign: eight islands, each unlocks new animals and buildings
  const LEVELS = [
    { level: 0, name: "Isla Primera", size: 64, seed: 1101, money: 32000, months: 12, text: "A small island to start your dream: build paths, an enclosure and hatch your first herbivores.", goals: [["stars", 2], ["species", 3], ["guests", 60], ["income", 4000]] },
    { level: 1, name: "Fern Cove", size: 68, seed: 2202, money: 34000, months: 12, text: "Pachycephalosaurus, Parasaurolophus and Ankylosaurus join the park – keep them healthy with a vet.", goals: [["stars", 2], ["species", 3], ["guests", 80]] },
    { level: 2, name: "Raptor Ridge", size: 72, seed: 3303, money: 38000, months: 12, text: "The first carnivores, from Velociraptor to the horned Carnotaurus. Steel fences and security keep the guests safe.", goals: [["stars", 2.5], ["has", "raptor"], ["value", 70000]] },
    { level: 3, name: "Permian Point", size: 76, seed: 4404, money: 40000, months: 12, text: "Creatures older than the dinosaurs: Moschops, Scutosaurus and Estemmenosuchus – hunted by Dimetrodon and Gorgonopsid.", goals: [["stars", 3], ["has", "dimetro"], ["has", "mosch"], ["money", 40000]] },
    { level: 4, name: "Long Neck Lagoon", size: 80, seed: 5505, money: 45000, months: 12, text: "Bring the giants Brachiosaurus and Diplodocus and open a restaurant for the crowds.", goals: [["stars", 3.5], ["has", "brachio"], ["guests", 150]] },
    { level: 5, name: "Sail Fin Delta", size: 86, seed: 6606, money: 50000, months: 12, text: "A delta full of water – perfect for the mighty Spinosaurus and the strange Deinocheirus.", goals: [["stars", 4], ["has", "spino"], ["income", 12000]] },
    { level: 6, name: "Tyrant Peak", size: 92, seed: 7707, money: 55000, months: 12, text: "The king arrives. Can your fences hold a Tyrannosaurus? Therizinosaurus brings claws of its own.", goals: [["stars", 4.5], ["has", "rex"], ["species", 8]] },
    { level: 7, name: "Dino Haven", size: 100, seed: 8808, money: 60000, months: 12, text: "Everything you have learned, on one big island, with the gigantic Giganotosaurus: build the perfect park.", goals: [["stars", 5], ["species", 12], ["guests", 250]] },
  ];
  const DECO = [null, "palm", "jungle", "araucaria", "fern", "bush", "rock"];
  const TREE = [0, 1, 1, 1, 0.6, 0.4, 0];      // cover value per decoration
  for (const k in SPECIES) ITEMS[k] = { name: SPECIES[k].name, cost: SPECIES[k].price, kind: "dino", sp: k, lv: SPECIES[k].lv, info: SPECIES[k].info };

  const idx = (i, j) => j * N + i;
  const inMap = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  /* ---------- noise ---------- */
  function vnoise(seed) {
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const h = (a, b) => U.hash(a * 7919 + b * 104729, seed);
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return U.lerp(U.lerp(a, b, sx), U.lerp(c, d, sx), sy);
    };
  }

  /* ---------- state ---------- */
  let S = null;
  const Sim = (XA.Sim = { get N() { return N; }, DAY, MONTH_DAYS, SEASON, SPECIES, ITEMS, STAFF, LEVELS, DECO, idx, inMap, get S() { return S; } });

  // opts (sandbox): size, money, escapes, hunt, unlock, upkeep
  // opts: level (campaign island 0..7) or sandbox with size, money, escapes, hunt, unlock, upkeep
  function newPark(seed = (Math.random() * 1e9) | 0, opts = {}) {
    const L = opts.level != null ? LEVELS[opts.level] : null;
    if (L) { opts = Object.assign({ size: L.size, money: L.money }, opts); seed = L.seed; }
    N = opts.size || 48; NN = N * N;
    Sim.ver = (Sim.ver || 0) + 1;
    S = {
      mapVer: Sim.ver * 100000,
      opts, sandbox: !!opts.sandbox,
      seed, t: 0, day: 0, month: 0, dayT: 0,
      terr: new Uint8Array(NN), path: new Uint8Array(NN), fence: new Uint8Array(NN), fhp: new Float32Array(NN),
      occ: new Int32Array(NN), deco: new Uint8Array(NN), region: new Int32Array(NN), pier: new Uint8Array(NN), fixed: new Uint8Array(NN),
      buildings: [], dinos: [], guests: [], regions: [], crates: [], park: -1, nextId: 1,
      money: opts.money != null ? opts.money : 30000, fee: 20, stars: 0, sat: 55, incidents: 0, guestsTotal: 0, dinoScore: 0,
      fin: newFin(), lastFin: null, news: [], fields: {}, dirty: true, spawnT: 0, over: false, value: 0,
      thoughts: {},
      level: L ? opts.level : null, campaign: !!L, monthsLimit: L ? L.months : null, won: false,
      dna: {}, exped: null, litter: new Uint8Array(NN), staff: [], storm: 0, vip: null, power: true,
    };
    // DNA: what can be hatched right away; the rest needs fossil expeditions
    for (const k in SPECIES) {
      const lv = SPECIES[k].lv;
      S.dna[k] = opts.unlock ? 100 : L ? (lv === 1 || lv < L.level + 1 ? 60 : 0) : (lv === 1 ? 60 : 0);
    }
    const nz = vnoise(seed), nz2 = vnoise(seed + 17), nz3 = vnoise(seed + 41);
    const c = (N - 1) / 2;
    const dist = (i, j) => Math.hypot(i - c, j - c) / (N / 2) + (nz(i / 7, j / 7) - 0.5) * 0.35;      // the island is where it is below 0.84
    const onIsland = (i, j) => i >= 2 && j >= 2 && i <= N - 3 && j <= N - 3 && dist(i, j) < 0.84;
    // the entrance stands on the coast in the south-east: how far does the island reach in the rows around it?
    const ej = Math.min(N - 12, Math.round(c + N * 0.29)), coast = [];
    for (let j = ej - 3; j <= ej + 3; j++) { let i = Math.round(c); while (onIsland(i + 1, j)) i++; coast.push(i); }
    const ei = Math.min(N - 11, coast.sort((a, b) => a - b)[3] - 3);
    setEntrance(ei, ej);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const d = dist(i, j), de = Math.hypot(i - ei, j - ej);
      let land = onIsland(i, j) || de < 5;
      if (i >= ei + 4 && Math.abs(j - ej - 0.5) < 4.5) land = false;          // the bay with the boat pier
      let t = land ? 1 : 0;
      const road = Math.abs(j - ej) < 3 && i <= ei && i > ei - 13;                // no lake across the first path
      if (land && d < 0.6 && nz2(i / 5, j / 5) > 0.74 && de > 8 && !road) t = 0;  // inland lakes
      if (t && nz3(i / 6, j / 6) > 0.62) t = 3;                                   // forest soil
      S.terr[idx(i, j)] = t;
    }
    // no single-tile spits or holes: they would vanish in the rounded coastline
    for (let pass = 0; pass < 2; pass++) {
      const t0 = S.terr.slice();
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const k = idx(i, j); let land = 0;
        for (const [a, b] of NB) if (t0[idx(i + a, j + b)]) land++;
        if (t0[k] && land < 2 && Math.hypot(i - ei, j - ej) > 3) S.terr[k] = 0;
        else if (!t0[k] && land >= 3 && i > 2 && j > 2 && i < N - 3 && j < N - 3) S.terr[k] = 1;
      }
    }
    oneIsland(ei - 1, ej - 1);
    beaches();
    // vegetation
    const r = U.rng(seed + 5);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = idx(i, j), t = S.terr[k];
      if (!t || Math.hypot(i - ei, j - ej) < 7 || nearWater(i, j, true)) continue;
      const p = r();
      if (t === 3) { if (p < 0.36) S.deco[k] = U.pick([2, 2, 3, 4, 4, 1]); }
      else if (t === 2) { if (p < 0.08) S.deco[k] = 1; }
      else if (p < 0.06) S.deco[k] = U.pick([1, 4, 5, 6, 3]);
    }
    // entrance gate and the first path
    const gate = placeObj("entrance", ei, ej - 1, true); gate.flip = true;      // 3x3, the road runs through its middle row
    for (let s = 1; s <= 9; s++) { const k = idx(ei - s, ej); S.path[k] = 1; S.deco[k] = 0; S.terr[k] = S.terr[k] || 1; }
    // through the gate and along the pier to the ferry
    for (let i = ei - 1; i <= ei + 8; i++) {
      const k = idx(i, ej); S.path[k] = 1; S.fixed[k] = 1; S.deco[k] = 0;
      if (i >= ei + 4) { S.terr[k] = 0; S.pier[k] = 1; } else if (i >= ei + 3) S.terr[k] = 2;
    }
    S.cam = { i: ei - 8, j: ej - 4 };
    recalc();
    return S;
  }
  // the gate stands at (ei, ej); from there a pier leads to the ferry
  function setEntrance(ei, ej) {
    S.entrance = { i: ei, j: ej, si: ei - 1, sj: ej, pi: ei + 8, pj: ej };
    S.boat = { st: "away", t: 3, x: ei + 22, y: ej + 2.05, view: "b", load: 0, spawnT: 0 };
  }
  // Land that is not connected with tile (i0, j0) sinks into the sea: there is only the main island. A connection has to be two
  // tiles wide, a single tile would vanish in the rounded coastline. So the search moves a square of 2 x 2 tiles over the land.
  function oneIsland(i0, j0) {
    const seen = new Uint8Array(NN), keep = new Uint8Array(NN), q = [idx(i0, j0)]; seen[q[0]] = 1;
    for (let h = 0; h < q.length; h++) {
      const k = q[h], i = k % N, j = (k / N) | 0;
      keep[k] = keep[k + 1] = keep[k + N] = keep[k + N + 1] = 1;
      for (const [a, b] of NB) {
        const x = i + a, y = j + b, n = idx(x, y);
        if (x < 0 || y < 0 || x > N - 2 || y > N - 2 || seen[n]) continue;
        seen[n] = 1;
        if (S.terr[n] && S.terr[n + 1] && S.terr[n + N] && S.terr[n + N + 1]) q.push(n);
      }
    }
    for (let k = 0; k < NN; k++) if (!keep[k]) S.terr[k] = 0;
  }
  function beaches() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = idx(i, j);
      if (!S.terr[k]) continue;
      let w = false;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (inMap(i + di, j + dj) && !S.terr[idx(i + di, j + dj)] && oceanLike(i + di, j + dj)) w = true;
      if (w && S.terr[k] === 1) S.terr[k] = 2;
    }
  }
  // water around the tile: 8 neighbours (diag) or the count of water among the 4 sides
  function nearWater(i, j, diag) {
    if (diag) { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inMap(i + a, j + b) && !S.terr[idx(i + a, j + b)]) return true; return false; }
    let n = 0; for (const [a, b] of NB) if (!inMap(i + a, j + b) || !S.terr[idx(i + a, j + b)]) n++;
    return n;
  }
  const oceanLike = (i, j) => Math.hypot(i - (N - 1) / 2, j - (N - 1) / 2) > N * 0.3;
  function newFin() { return { entry: 0, shops: 0, rides: 0, build: 0, upkeep: 0, staff: 0, food: 0, other: 0 }; }
  function pay(n, cat) { S.money -= n; S.fin[cat] = (S.fin[cat] || 0) + n; }
  function earn(n, cat) { S.money += n; S.fin[cat] = (S.fin[cat] || 0) + n; }
  function news(text, i, j, kind = "info") { S.news.unshift({ text, i, j, kind, t: 0 }); if (S.news.length > 6) S.news.length = 6; if (Sim.onNews) Sim.onNews(text, kind); }

  /* ---------- placing ---------- */
  function footprint(it, ci, cj) { const n = it.n || 1, o = Math.floor((n - 1) / 2); return { i: ci - o, j: cj - o, n }; }
  function tileFree(i, j) {
    if (!inMap(i, j)) return false;
    const k = idx(i, j);
    return S.terr[k] && !S.path[k] && !S.fence[k] && !S.occ[k];
  }
  function dinoNear(i, j, r = 0.75) { return S.dinos.some((d) => d.state !== "crate" && !d.dead && Math.abs(d.x - (i + 0.5)) < r && Math.abs(d.y - (j + 0.5)) < r); }
  // can the item go on tile (ci, cj)? -> { ok, cost, why }
  // is the item available on this island?
  function avail(key) { const it = ITEMS[key]; return !S.campaign || !it || (it.lv || 1) <= S.level + 1; }
  function check(key, ci, cj) {
    const it = ITEMS[key];
    if (S.dirty) recalc();
    if (!inMap(ci, cj)) return { ok: false, why: "" };
    if (!avail(key)) return { ok: false, why: `Comes with island ${it.lv}` };
    const k = idx(ci, cj);
    switch (it.kind) {
      case "path":
        if (S.path[k]) return { ok: false, cost: 0, why: "", skip: true };
        if (!tileFree(ci, cj)) return { ok: false, why: "Blocked" };
        return { ok: true, cost: it.cost };
      case "fence":
        if (S.fence[k]) {
          if (S.fence[k] === it.ft && S.fhp[k] >= it.hp) return { ok: false, skip: true, why: "" };
          return { ok: true, cost: S.fence[k] === it.ft ? Math.ceil(it.cost * 0.5) : it.cost, repair: S.fence[k] === it.ft };
        }
        if (!tileFree(ci, cj)) return { ok: false, why: "Blocked" };
        if (dinoNear(ci, cj)) return { ok: false, why: "A dinosaur is in the way" };
        return { ok: true, cost: it.cost };
      case "obj": {
        const f = footprint(it, ci, cj);
        for (let j = f.j; j < f.j + f.n; j++) for (let i = f.i; i < f.i + f.n; i++) if (!tileFree(i, j) || dinoNear(i, j, 0.9)) return { ok: false, why: "Not enough room" };
        if ((it.shop || (it.attr && it.attr !== "tour")) && !accessTiles(f.i, f.j, f.n).length) return { ok: false, why: "Must touch a path" };
        if (key === "hatchery" && S.buildings.some((b) => b.type === "hatchery")) return { ok: false, why: "You already have a hatchery" };
        return { ok: true, cost: it.cost };
      }
      case "deco":
        if (S.deco[k] === it.d) return { ok: false, skip: true, why: "" };
        if (!tileFree(ci, cj)) return { ok: false, why: "Blocked" };
        if (nearWater(ci, cj) >= 2) return { ok: false, why: "Too close to the water" };
        return { ok: true, cost: it.cost };
      case "terra":
        if (key === "dig") {
          if (!tileFree(ci, cj) || dinoNear(ci, cj)) return { ok: false, why: "Blocked" };
          return { ok: true, cost: it.cost };
        }
        if (S.terr[k] || S.pier[k] || ci < 3 || cj < 3 || ci > N - 4 || cj > N - 4) return { ok: false, skip: true, why: "" };
        if (Math.abs(cj - S.entrance.pj - 1) < 3 && ci > S.entrance.i + 2) return { ok: false, why: "The ferry needs open water" };
        return { ok: true, cost: it.cost };
      case "dino": {
        const sp = SPECIES[it.sp];
        if (!avail(key)) return { ok: false, why: `Comes with island ${it.lv}` };
        if (!S.buildings.some((b) => b.type === "hatchery")) return { ok: false, why: "Build a hatchery first" };
        if (S.dna[it.sp] < 50) return { ok: false, why: `Needs 50% DNA (${Math.floor(S.dna[it.sp])}%) – send an expedition from the lab` };
        const rg = S.regions[S.region[k]];
        if (!rg || !rg.encl || !walkable(k)) return { ok: false, why: "Place it inside a closed enclosure" };
        return { ok: true, cost: it.cost };
      }
      case "demolish": {
        if (S.occ[k]) { const b = byId(S.occ[k]); if (b && b.type === "entrance") return { ok: false, why: "The entrance stays" }; return { ok: true, cost: 0 }; }
        if (S.fixed[k]) return { ok: false, why: "The way to the ferry stays" };
        if (S.fence[k] || S.path[k] || S.deco[k]) return { ok: true, cost: 0 };
        return { ok: false, skip: true, why: "" };
      }
    }
    return { ok: false, why: "" };
  }
  function apply(key, ci, cj, flip) {
    const c = check(key, ci, cj);
    if (!c.ok) return c;
    if (c.cost > S.money) return { ok: false, why: "Not enough money" };
    const it = ITEMS[key], k = idx(ci, cj);
    switch (it.kind) {
      case "path": S.path[k] = 1; S.deco[k] = 0; break;
      case "fence": S.fence[k] = it.ft; S.fhp[k] = it.hp; S.deco[k] = 0; break;
      case "obj": { const f = footprint(it, ci, cj); placeObj(key, f.i, f.j, false, flip); break; }
      case "deco": S.deco[k] = it.d; break;
      case "terra":
        if (key === "dig") {
          S.terr[k] = 0; S.deco[k] = 0;
          for (const [a, b] of NB) if (inMap(ci + a, cj + b) && S.deco[idx(ci + a, cj + b)] && nearWater(ci + a, cj + b) >= 2) S.deco[idx(ci + a, cj + b)] = 0;   // no trees in the water
        }
        else S.terr[k] = 1;
        break;
      case "dino": addDino(it.sp, ci + 0.5, cj + 0.5); break;
      case "demolish": demolish(ci, cj); break;
    }
    if (c.cost) pay(c.cost, "build");
    if (it.kind !== "dino") S.dirty = true;       // plants change the cover of enclosures too
    S.mapVer = (S.mapVer || 0) + 1;
    return { ok: true, cost: c.cost };
  }
  function placeObj(type, i, j, fixed, flip) {
    const it = ITEMS[type] || { n: 3, spr: type }, n = type === "entrance" ? 3 : it.n;
    const b = { id: S.nextId++, type, i, j, n, flip: !!flip, fixed: !!fixed, served: 0 };
    if (it.feeder) b.stock = 12;
    for (let y = j; y < j + n; y++) for (let x = i; x < i + n; x++) { const k = idx(x, y); S.occ[k] = b.id; S.deco[k] = 0; S.terr[k] = S.terr[k] || 1; }
    S.buildings.push(b);
    return b;
  }
  const byId = (id) => S.buildings.find((b) => b.id === id);
  function demolish(i, j) {
    const k = idx(i, j);
    if (S.occ[k]) {
      const b = byId(S.occ[k]);
      for (let y = b.j; y < b.j + b.n; y++) for (let x = b.i; x < b.i + b.n; x++) S.occ[idx(x, y)] = 0;
      S.buildings.splice(S.buildings.indexOf(b), 1);
      earn(Math.round((ITEMS[b.type].cost || 0) * 0.5), "other");
      for (const g of S.guests) if (g.use && g.use.b === b) endUse(g);
    } else if (S.fence[k]) { earn(Math.round(ITEMS[S.fence[k] === 2 ? "fence_s" : "fence_w"].cost * 0.25), "other"); S.fence[k] = 0; }
    else if (S.path[k]) S.path[k] = 0;
    else S.deco[k] = 0;
  }
  function accessTiles(i0, j0, n) {
    const out = [];
    for (let y = j0 - 1; y <= j0 + n; y++) for (let x = i0 - 1; x <= i0 + n; x++) {
      const side = (x === i0 - 1 || x === i0 + n) !== (y === j0 - 1 || y === j0 + n);   // edge, not corner
      if (side && inMap(x, y) && S.path[idx(x, y)]) out.push(idx(x, y));
    }
    return out;
  }
  const walkable = (k) => S.terr[k] && !S.fence[k] && !S.occ[k];

  /* ---------- regions (enclosures) and guest routes ---------- */
  function recalc() {
    S.dirty = false;
    const reg = S.region; reg.fill(-1);
    S.regions = [];
    for (let s = 0; s < NN; s++) {
      if (reg[s] !== -1 || !S.terr[s] || S.fence[s]) continue;
      const r = { id: S.regions.length, tiles: [], walk: [], paths: 0, shops: 0, water: 0, cover: 0, feed: { h: [], c: [] }, fenceAdj: [], encl: false };
      const q = [s]; reg[s] = r.id;
      while (q.length) {
        const k = q.pop(), i = k % N, j = (k / N) | 0;
        r.tiles.push(k);
        if (S.path[k]) r.paths++;
        if (S.occ[k]) { const b = byId(S.occ[k]); const it = ITEMS[b.type]; if (it && it.feeder) { if (!r.feed[it.feeder].includes(b)) r.feed[it.feeder].push(b); } else r.shops++; }
        else r.walk.push(k);
        r.cover += TREE[S.deco[k]] + (S.terr[k] === 3 ? 0.3 : 0);
        for (const [di, dj] of NB) {
          const x = i + di, y = j + dj;
          if (!inMap(x, y)) continue;
          const n = idx(x, y);
          if (!S.terr[n]) { r.water++; continue; }
          if (S.fence[n]) { if (walkable(k)) r.fenceAdj.push([n, k]); continue; }
          if (reg[n] === -1) { reg[n] = r.id; q.push(n); }
        }
      }
      S.regions.push(r);
    }
    const ent = idx(S.entrance.si, S.entrance.sj);
    S.park = reg[ent];
    for (const r of S.regions) {
      r.forest = Math.min(1, r.cover / Math.max(1, r.tiles.length));
      r.encl = r.id !== S.park && r.paths === 0 && r.shops === 0 && r.walk.length >= 6;
    }
    // escapes after a fence broke or was removed
    for (const d of S.dinos) {
      if (d.state === "crate") continue;
      const r = S.regions[reg[idx(d.x | 0, d.y | 0)]];
      const free = !r || !r.encl;
      if (free && !d.escaped) {
        d.escaped = true; d.path = null; d.state = "idle";
        news(`${SPECIES[d.sp].name} escaped!`, d.x, d.y, "alarm");
        S.incidents += 1;
      } else if (!free) d.escaped = false;
      d.region = r ? r.id : -1;
    }
    regionStats();
    fields();
  }
  // distance fields over the path network for every guest goal
  function fields() {
    const F = {};
    const goals = { exit: [idx(S.entrance.pi, S.entrance.pj)], hunger: [], thirst: [], bladder: [] };
    for (const a of ATTRS) goals[a] = [];
    for (const b of S.buildings) {
      const it = ITEMS[b.type];
      if (!it) continue;
      if (it.shop) for (const a of accessTiles(b.i, b.j, b.n)) goals[it.shop].push(a);
      if (it.attr) for (const a of accessTiles(b.i, b.j, b.n)) goals[it.attr].push(a);
    }
    for (const g in goals) {
      const f = new Int16Array(NN).fill(-1), q = [];
      for (const s of goals[g]) if (S.path[s] && f[s] < 0) { f[s] = 0; q.push(s); }
      for (let h = 0; h < q.length; h++) {
        const k = q[h], i = k % N, j = (k / N) | 0;
        for (const [di, dj] of NB) { const x = i + di, y = j + dj; if (!inMap(x, y)) continue; const n = idx(x, y); if (S.path[n] && f[n] < 0) { f[n] = f[k] + 1; q.push(n); } }
      }
      F[g] = f;
    }
    S.fields = F;
    // where guests can stroll: every path tile they can reach, and how far the farthest one is from the ferry
    S.walks = []; S.extent = 0;
    for (let k = 0; k < NN; k++) if (S.path[k] && !S.fixed[k] && F.exit[k] >= 0) { S.walks.push(k); if (F.exit[k] > S.extent) S.extent = F.exit[k]; }
  }

  /* ---------- dinosaurs ---------- */
  function addDino(sp, x, y) {
    const d = { id: S.nextId++, sp, x, y, dir: (Math.random() * 4) | 0, state: "idle", t: U.rand(1, 3), path: null, hunger: 85, stress: 0, comfort: 70, age: 0, darts: 0, dartT: 0, escaped: false, region: S.region[idx(x | 0, y | 0)], home: [x | 0, y | 0], starve: 0, anim: Math.random() * 10, hitT: 0 };
    S.dinos.push(d);
    return d;
  }
  // BFS over walkable tiles from the dino to the first tile that matches goal(k)
  function route(fromK, goal, maxN = 4000) {
    if (goal(fromK)) return [];
    const prev = new Int32Array(NN).fill(-2), q = [fromK]; prev[fromK] = -1;
    for (let h = 0; h < q.length && h < maxN; h++) {
      const k = q[h], i = k % N, j = (k / N) | 0;
      for (const [di, dj] of NB) {
        const x = i + di, y = j + dj;
        if (!inMap(x, y)) continue;
        const n = idx(x, y);
        if (prev[n] !== -2 || !walkable(n)) continue;
        prev[n] = k;
        if (goal(n)) { const p = []; let c = n; while (c !== fromK) { p.push(c); c = prev[c]; } return p.reverse(); }
        q.push(n);
      }
    }
    return null;
  }
  const dk = (d) => idx(U.clamp(d.x | 0, 0, N - 1), U.clamp(d.y | 0, 0, N - 1));
  function regionStats() {
    // dinosaurs per region and species, carnivore presence
    for (const r of S.regions) { r.count = {}; r.need = 0; r.carn = 0; r.herb = 0; }
    for (const d of S.dinos) {
      if (d.state === "crate" || d.dead) continue;
      const r = S.regions[d.region];
      if (!r) continue;
      r.count[d.sp] = (r.count[d.sp] || 0) + 1; r.need += SPECIES[d.sp].space;
      if (SPECIES[d.sp].diet === "c") r.carn++; else r.herb++;
    }
  }
  function comfortOf(d) {
    const sp = SPECIES[d.sp], r = S.regions[d.region];
    if (!r || d.escaped) return { total: 20, food: 0, space: 0, water: 0, forest: 0, social: 0, danger: 1 };
    const food = r.feed[sp.diet].length ? 1 : 0;
    const space = Math.min(1, r.walk.length / Math.max(1, r.need));
    const water = sp.water ? Math.min(1, r.water / 10) : r.water > 0 ? 1 : 0;
    const forest = U.clamp(1 - Math.abs(r.forest - sp.forest) * 1.8, 0, 1);
    const n = r.count[d.sp] || 0;
    const social = n < sp.group[0] ? 0.35 + 0.65 * (n / sp.group[0]) : n > sp.group[1] ? Math.max(0.2, 1 - (n - sp.group[1]) * 0.35) : 1;
    const danger = sp.diet === "h" && r.carn > 0 ? 0.55 : 1;
    const total = 100 * (0.25 * food + 0.25 * space + 0.15 * water + 0.15 * forest + 0.2 * social) * danger * (d.sick ? 0.75 : 1);
    return { total, food, space, water, forest, social, danger };
  }
  function goTo(d, path, state) { d.path = path; d.state = state; d.pi = 0; }
  function dinoThink(d) {
    const sp = SPECIES[d.sp], k = dk(d), r = S.regions[d.region];
    // hunt: hungry carnivore and prey in reach
    if (sp.diet === "c" && d.hunger < 55 && S.opts.hunt !== false) {
      const prey = S.dinos.filter((o) => o !== d && !o.dead && o.state !== "crate" && SPECIES[o.sp].diet === "h" && (o.region === d.region || d.escaped)).sort((a, b) => U.dist2(a.x, a.y, d.x, d.y) - U.dist2(b.x, b.y, d.x, d.y))[0];
      if (prey && U.dist2(prey.x, prey.y, d.x, d.y) < 400) { const pk = dk(prey); const p = route(k, (n) => n === pk, 2500); if (p) { d.prey = prey; goTo(d, p, "hunt"); return; } }
    }
    if (d.escaped) {
      if (sp.diet === "c") {
        const g = S.guests.filter((g) => !g.hidden && g.st !== "gone").sort((a, b) => U.dist2(a.x, a.y, d.x, d.y) - U.dist2(b.x, b.y, d.x, d.y))[0];
        if (g && U.dist2(g.x, g.y, d.x, d.y) < 144) { const gk = idx(g.x | 0, g.y | 0); const p = route(k, (n) => n === gk, 2000); if (p) { d.chase = g; goTo(d, p.slice(0, 4), "walk"); return; } }
      }
      const tx = U.clamp((d.x + U.rand(-6, 6)) | 0, 1, N - 2), ty = U.clamp((d.y + U.rand(-6, 6)) | 0, 1, N - 2), tk = idx(tx, ty);
      const p = walkable(tk) ? route(k, (n) => n === tk, 1500) : null;
      if (p) goTo(d, p, "walk"); else { d.state = "idle"; d.t = 1; }
      return;
    }
    if (!r) { d.state = "idle"; d.t = 2; return; }
    // eat at a feeder
    const feeders = r.feed[sp.diet].filter((b) => b.stock > 0 || S.demo);
    if (d.hunger < 50 && feeders.length) {
      // a free place next to one of the feeders that still has food
      const ring = []; for (const b of feeders) for (const a of ringTiles(b)) ring.push(a);
      const free = ring.filter((a) => !S.dinos.some((o) => o !== d && !o.dead && Math.abs(o.x - (a % N) - 0.5) < 0.9 && Math.abs(o.y - ((a / N) | 0) - 0.5) < 0.9));
      const goal = U.pick(free.length ? free : ring);
      const p = goal != null ? route(k, (n) => n === goal) : null;
      if (p) { d.feeder = feeders.find((b) => ringTiles(b).includes(goal)) || feeders[0]; goTo(d, p, "toFeed"); return; }
    }
    if (d.hunger < 30 && r.feed[sp.diet].length && !feeders.length && (!S.emptyWarn || S.t - S.emptyWarn > 40)) {
      S.emptyWarn = S.t; news("A feeder is empty – hire rangers or refill it yourself.", d.x, d.y, "warn");
    }
    // stressed: go for the fence
    if (S.opts.escapes !== false && d.stress > (sp.angry || 70) && r.fenceAdj.length) {
      let best = null, bd = 1e9;
      for (const [f, st] of r.fenceAdj) { const dd = U.dist2(st % N, (st / N) | 0, d.x, d.y) + Math.random() * 20; if (dd < bd) { bd = dd; best = [f, st]; } }
      const p = route(k, (n) => n === best[1]);
      if (p) { d.fenceK = best[0]; goTo(d, p, "toFence"); return; }
    }
    // wander
    if (Math.random() < 0.35) { d.state = "idle"; d.t = U.rand(2, 5); return; }
    let tk = r.walk[(Math.random() * r.walk.length) | 0];
    for (let n = 0; n < 6 && S.dinos.some((o) => o !== d && !o.dead && U.dist2(o.x, o.y, (tk % N) + 0.5, ((tk / N) | 0) + 0.5) < 1.2); n++) tk = r.walk[(Math.random() * r.walk.length) | 0];
    const p = U.dist2(tk % N, (tk / N) | 0, d.x, d.y) < 150 ? route(k, (n) => n === tk) : null;
    if (p) goTo(d, p, "walk"); else { d.state = "idle"; d.t = 1.5; }
  }
  function ringTiles(b) {
    const out = [];
    for (let y = b.j - 1; y <= b.j + b.n; y++) for (let x = b.i - 1; x <= b.i + b.n; x++) if (inMap(x, y) && walkable(idx(x, y))) out.push(idx(x, y));
    return out;
  }
  const RAD = { trike: 0.62, stego: 0.66, rex: 0.8, raptor: 0.32, galli: 0.38, parasaur: 0.6, ankylo: 0.64, dilo: 0.38, mosch: 0.5, dimetro: 0.55, brachio: 0.95, spino: 0.85,
    iguano: 0.6, pachy: 0.42, carno: 0.58, scuto: 0.52, estem: 0.55, gorgo: 0.52, diplo: 0.95, amarga: 0.72, deino: 0.68, allo: 0.68, theri: 0.66, giga: 0.85 };
  function blocked(d, nx, ny) {
    // another dinosaur right in front: wait instead of walking into it
    for (const o of S.dinos) {
      if (o === d || o.dead || o.state === "crate") continue;
      const r = (RAD[d.sp] + RAD[o.sp]) * 0.85, dx = o.x - d.x, dy = o.y - d.y, dd = Math.hypot(dx, dy);
      if (dd < r && dx * nx + dy * ny > 0.2 * dd) return o;
    }
    return null;
  }
  function separate(dt) {
    const L = S.dinos.filter((d) => !d.dead && d.state !== "crate");
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
      const p = L[a], q = L[b], r = (RAD[p.sp] + RAD[q.sp]) * 0.8;
      let dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d < 1e-3) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d = Math.hypot(dx, dy); }
      const push = Math.min(r - d, dt * 1.5) / 2, ux = dx / d, uy = dy / d;
      const wp = p.state === "sleep" ? 0 : q.state === "sleep" ? 2 : 1, wq = 2 - wp;      // sleepers do not move
      nudge(p, -ux * push * wp, -uy * push * wp); nudge(q, ux * push * wq, uy * push * wq);
    }
  }
  function nudge(d, mx, my) {
    const nx = d.x + mx, ny = d.y + my, k0 = dk(d), k1 = idx(U.clamp(nx | 0, 0, N - 1), U.clamp(ny | 0, 0, N - 1));
    if (k1 !== k0 && (!walkable(k1) || S.region[k1] !== S.region[k0])) return;
    d.x = nx; d.y = ny;
  }
  function stepPath(d, dt, speed) {
    if (!d.path || d.pi >= d.path.length) return true;
    {
      const k = d.path[d.pi], tx = (k % N) + 0.5 - d.x, ty = ((k / N) | 0) + 0.5 - d.y, l = Math.hypot(tx, ty) || 1;
      if (d.state !== "hunt" && blocked(d, tx / l, ty / l)) {
        d.waitT = (d.waitT || 0) + dt;
        if (d.waitT > 1.2) { d.waitT = 0; d.path = null; return true; }     // give up, think again
        return false;
      }
      d.waitT = 0;
    }
    const k = d.path[d.pi];
    if (!walkable(k)) { d.path = null; return true; }
    const tx = (k % N) + 0.5, ty = ((k / N) | 0) + 0.5, dx = tx - d.x, dy = ty - d.y, l = Math.hypot(dx, dy);
    d.moving = true;
    const sdx = dx - dy;                                   // screen direction
    if (Math.abs(dx) + Math.abs(dy) > 0.02) d.dir = dirOf(dx, dy);
    if (l <= speed * dt) { d.x = tx; d.y = ty; d.pi++; return d.pi >= d.path.length; }
    d.x += (dx / l) * speed * dt; d.y += (dy / l) * speed * dt;
    d.moving = true;
    return false;
  }
  function dinoUpdate(d, dt) {
    const sp = SPECIES[d.sp];
    d.anim += dt; d.moving = false;
    if (d.state === "crate") {
      const hk = idx(d.home[0], d.home[1]), r = S.regions[S.region[hk]];
      if (r && r.encl && walkable(hk)) { d.state = "idle"; d.t = 2; d.x = d.home[0] + 0.5; d.y = d.home[1] + 0.5; d.escaped = false; d.region = r.id; d.stress = 20; d.darts = 0; news(`${sp.name} is back in its enclosure.`, d.x, d.y); }
      return;
    }
    d.age += dt;
    if (d.health == null) d.health = 100;
    if (d.sick) { d.health -= dt * 0.25; if (d.health <= 0) { d.dead = true; news(`A sick ${sp.name} died – vets could have saved it.`, d.x, d.y, "alarm"); return; } }
    else d.health = Math.min(100, d.health + dt * 0.05);
    d.hunger = Math.max(0, d.hunger - dt * (sp.diet === "c" ? 2.4 : 2.0));
    d.starve = d.hunger <= 0 ? d.starve + dt : 0;
    if (d.starve > DAY * 5) { d.dead = true; news(`${sp.name} starved – put a feeder into its enclosure!`, d.x, d.y, "alarm"); return; }
    if ((d.dartT -= dt) <= 0) d.darts = 0;
    if (d.state === "sleep") {
      d.t -= dt;
      if (d.escaped && d.t < 16) { d.state = "crate"; d.path = null; news(`Rangers took the ${sp.name} into a transport crate.`, d.x, d.y); return; }
      if (d.t <= 0) { d.state = "idle"; d.t = 1; d.darts = 0; }
      return;
    }
    const c = comfortOf(d); d.comfort = c.total; d.cf = c;
    const target = (d.comfort < 60 ? (60 - d.comfort) * 1.7 : 0) + (d.hunger < 15 ? 45 : 0) + (d.escaped ? 50 : 0);
    d.stress += (target - d.stress) * Math.min(1, dt * 0.06);
    const speed = sp.speed * (d.state === "hunt" || d.chase ? 1.8 : 1) * (0.55 + 0.45 * Math.min(1, d.age / (DAY * 3)));
    switch (d.state) {
      case "idle": if ((d.t -= dt) <= 0) dinoThink(d); break;
      case "walk":
        if (d.chase) {
          const g = d.chase;
          if (g.st === "gone" || g.hidden) d.chase = null;
          else if (U.dist2(g.x, g.y, d.x, d.y) < 0.5) { scare(g, true); d.chase = null; d.state = "idle"; d.t = 3; break; }
        }
        if (stepPath(d, dt, speed)) { d.chase = null; d.state = "idle"; d.t = U.rand(0.5, 3); }
        break;
      case "hunt": {
        const p = d.prey;
        if (!p || p.dead || p.state === "crate") { d.state = "idle"; d.t = 1; break; }
        if (U.dist2(p.x, p.y, d.x, d.y) < 0.8) {
          p.dead = true; d.hunger = 100; d.hunter = true; d.feeder = null; d.state = "eat"; d.t = 4; d.dir = dirOf(p.x - d.x, p.y - d.y);
          news(`The ${sp.name} hunted a ${SPECIES[p.sp].name}!`, d.x, d.y, "alarm"); if (Sim.onEvent) Sim.onEvent("roar", d); break;
        }
        if (stepPath(d, dt, speed) || ((d.t -= dt) < -1.2)) { d.t = 0; dinoThink(d); if (d.state === "hunt") d.t = 0; }
        break;
      }
      case "toFeed": if (stepPath(d, dt, speed)) { d.state = "eat"; d.t = 4; const b = d.feeder; if (b) d.dir = dirOf(b.i + b.n / 2 - d.x, b.j + b.n / 2 - d.y); } break;
      case "eat":
        if ((d.t -= dt) <= 0) {
          const fb = d.feeder;
          if (fb && (fb.stock > 0 || S.demo) && S.buildings.includes(fb)) { if (!S.demo) fb.stock--; d.hunger = 100; }
          else if (d.hunter) { d.hunger = 100; d.hunter = false; }
          d.state = "idle"; d.t = U.rand(1, 3);
        }
        break;
      case "toFence": if (stepPath(d, dt, speed)) { d.state = "attack"; d.t = 0; const fx = (d.fenceK % N) + 0.5, fy = ((d.fenceK / N) | 0) + 0.5; d.dir = dirOf(fx - d.x, fy - d.y); } break;
      case "attack": {
        const f = d.fenceK;
        if (!S.fence[f] || d.stress < (sp.angry || 70) - 28) { d.state = "idle"; d.t = 2; break; }
        d.hitT = (d.hitT || 0) + dt;
        const armor = S.fence[f] === 2 ? (S.power === false ? 0.7 : ITEMS.fence_s.armor) : 1;
        S.fhp[f] -= sp.strength * armor * dt;
        if (!S.fenceWarn || S.t - S.fenceWarn > 25) { S.fenceWarn = S.t; news(`A ${sp.name} is attacking a fence!`, f % N, (f / N) | 0, "warn"); if (Sim.onEvent) Sim.onEvent("roar", d); }
        if (S.fhp[f] <= 0) { S.fence[f] = 0; S.fhp[f] = 0; S.mapVer = (S.mapVer || 0) + 1; recalc(); if (Sim.onEvent) Sim.onEvent("break", d); d.state = "idle"; d.t = 1; }
        break;
      }
    }
  }
  function dart(d) {
    if (d.state === "crate" || d.dead) return false;
    if (S.money < ITEMS.dart.cost) return false;
    pay(ITEMS.dart.cost, "other");
    if (d.state === "sleep") return true;
    d.darts++; d.dartT = 30;
    if (d.darts >= SPECIES[d.sp].darts) { d.state = "sleep"; d.t = 20; d.path = null; d.chase = null; d.stress = Math.max(0, d.stress - 35); }
    return true;
  }
  function refill(b) {
    const meal = ITEMS[b.type].feeder === "c" ? 35 : 15, c = (12 - b.stock) * meal;
    if (c <= 0) return { ok: false, why: "Already full" };
    if (c > S.money) return { ok: false, why: "Not enough money" };
    pay(c, "food"); b.stock = 12; return { ok: true, cost: c };
  }
  function sellDino(d) { d.dead = true; d.sold = true; earn(Math.round(SPECIES[d.sp].price * 0.3), "other"); }

  /* ---------- guests ---------- */
  const NEEDS = ["hunger", "thirst", "bladder"];
  const ATTRS = ["view", "tour", "play", "shop", "museum", "petting", "adventure"];
  function shuffled(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [r[i], r[j]] = [r[j], r[i]]; } return r; }
  function spawnGuest() {
    const e = S.entrance;
    const g = {
      id: S.nextId++, x: e.pi + 0.5, y: e.pj + 0.5, ti: e.pi, tj: e.pj, pi: e.pi, pj: e.pj, fi: e.pi + 1, fj: e.pj, p: 1,
      v: (Math.random() * 9) | 0, side: U.rand(-0.24, 0.24), speed: U.rand(0.9, 1.25),
      hunger: U.rand(0, 40), thirst: U.rand(0, 40), bladder: U.rand(0, 30), joy: 60, money: U.rand(60, 190),
      seen: {}, did: {}, t: 0, stay: U.rand(DAY * 6, DAY * 11), st: "walk", goal: null, thought: "", thT: 0, use: null, z: 0, dir: 2, ap: Math.random() * 4, moving: false,
      route: null, linger: 0, pace: 1,
    };
    // a big park takes longer to see; its guests get tired of it more slowly
    const more = Math.max(0, S.extent - 40) * 1.2;
    g.pace = (1 + g.stay / (g.stay + more)) / 2; g.stay += more;
    S.guests.push(g); S.guestsTotal++;
    earn(S.fee, "entry");
  }
  function think(g, text) { g.thought = text; g.thT = 8; S.thoughts[text] = (S.thoughts[text] || 0) + 1; }
  function scare(g, hit) {
    if (g.st === "flee" || g.st === "gone") return;
    if (g.use) endUse(g);
    if (g.st === "queue") g.queue = null;
    g.route = null;
    g.st = "flee"; g.goal = "exit"; g.joy = Math.max(0, g.joy - (hit ? 60 : 30)); think(g, hit ? "A dinosaur attacked me!" : "Run! A dinosaur is loose!");
    if (hit) { pay(800, "other"); S.incidents += 0.5; news("A guest was injured – $800 compensation", g.x, g.y, "alarm"); if (Sim.onEvent) Sim.onEvent("scream", g); }
  }
  // A guest picks the next part of the park to see. Of some random places on the paths it is the one with the fewest guests around
  // or on their way to it, so that they spread over the whole park. g.route holds the tiles up to there, the next one last.
  function stroll(g, from) {
    const W = S.walks;
    g.route = null;
    if (!W || W.length < 8) return;
    let aim = -1, best = 1e9;
    for (let n = 0; n < 12; n++) {
      const k = W[(Math.random() * W.length) | 0], i = k % N, j = (k / N) | 0;
      let c = Math.random() * 0.5 + (Math.abs(i - from % N) + Math.abs(j - ((from / N) | 0))) / (S.extent + 1);
      for (const d of S.dinos) if (!g.seen[d.sp] && d.state !== "crate" && !d.dead && !d.escaped && U.dist2(d.x, d.y, i + 0.5, j + 0.5) < 20) { c -= 2; break; }      // animals they do not know yet
      for (const o of S.guests) {
        if (o === g || o.st === "leave" || o.st === "wait" || o.st === "gone") continue;
        const a = o.route ? o.route[0] : idx(o.ti, o.tj);
        if (Math.abs(a % N - i) < 6 && Math.abs(((a / N) | 0) - j) < 6) c++;
      }
      if (c < best) { best = c; aim = k; }
    }
    if (aim === from) return;
    // search from the aim back to the guest; the order of the directions varies, so that not everybody takes the same way
    const prev = new Int32Array(NN).fill(-1), q = [aim], dirs = shuffled(NB); prev[aim] = aim;
    for (let h = 0; h < q.length && prev[from] < 0; h++) {
      const k = q[h], i = k % N, j = (k / N) | 0;
      for (const [a, b] of dirs) if (inMap(i + a, j + b)) { const n = idx(i + a, j + b); if (S.path[n] && prev[n] < 0) { prev[n] = k; q.push(n); } }
    }
    if (prev[from] < 0) return;
    const way = [];
    for (let k = from; k !== aim;) { k = prev[k]; way.push(k); }
    g.route = way.reverse();
  }
  function guestUpdate(g, dt) {
    g.t += dt; g.thT -= dt;
    g.moving = false;
    if (g.use) { useUpdate(g, dt); return; }
    if (g.st === "queue") {
      const b = g.queue;
      if (!S.buildings.includes(b)) { g.st = "walk"; g.queue = null; return; }
      if (freeSpot(b, 0) >= 0) { g.st = "walk"; g.queue = null; startUse(g, b); return; }
      if ((g.qT -= dt) <= 0) {
        const a = ITEMS[b.type].attr; if (a) g.did[a] = 1;           // no second try, there is more to see
        g.st = "walk"; g.queue = null; g.goal = null; think(g, "The queue is far too long!"); g.joy -= 3; g.p = 1;
      }
      return;
    }
    if (g.st === "wait") {          // waiting at the pier for the ferry home
      if (S.boat.st === "docked") { g.st = "gone"; S.sat = U.lerp(S.sat, g.joy, 0.06); }
      return;
    }
    for (const n of NEEDS) g[n] = Math.min(100, g[n] + dt * (n === "thirst" ? 0.5 : n === "hunger" ? 0.38 : 0.32));
    // movement from tile (pi,pj) to (ti,tj)
    const sp = g.speed * (g.st === "flee" ? 2.4 : g.route || g.goal ? 1.4 : 1);      // brisk with an aim, else a stroll
    g.p += dt * sp;
    if (g.p >= 1) {
      g.pi = g.ti; g.pj = g.tj; g.p = 0;
      const k = idx(g.ti, g.tj);
      if (!S.path[k]) { g.st = "gone"; S.sat = U.lerp(S.sat, g.joy * 0.6, 0.05); return; }   // path removed under the guest
      arrive(g, k);
      if (g.st === "gone") return;
    }
    const a = g.p, x0 = g.pi + 0.5, y0 = g.pj + 0.5, x1 = g.ti + 0.5, y1 = g.tj + 0.5;
    const dx = x1 - x0, dy = y1 - y0;
    g.x = x0 + dx * a - dy * g.side; g.y = y0 + dy * a + dx * g.side;
    if (dx || dy) { g.dir = dirOf(dx, dy); g.moving = true; g.ap += dt * sp * 4.2; }
  }
  // 0 = towards the lower left (front), 1 = lower right (front, mirrored), 2 = upper right (back), 3 = upper left (back, mirrored)
  function dirOf(dx, dy) { return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 0 : 2); }
  Sim.dirOf = dirOf;

  /* ---------- guests using buildings ---------- */
  function spotPos(b, sp) {
    const u = b.flip ? sp[1] : sp[0], v = b.flip ? sp[0] : sp[1];
    return [b.i + u, b.j + v, sp[2] || 0];
  }
  function freeSpot(b, stage) {
    const st = ITEMS[b.type].stages[stage]; b.taken = b.taken || {};
    const free = st.spots.map((_, n) => n).filter((n) => !b.taken[stage + ":" + n]);
    return free.length ? U.pick(free) : -1;
  }
  function startUse(g, b) {
    const n = freeSpot(b, 0);
    if (n < 0) return false;
    g.use = { b, stage: 0, spot: n, ph: "in", t: 0, ax: g.x, ay: g.y, k: idx(g.ti, g.tj) };
    b.taken[0 + ":" + n] = g;
    walkTo(g, spotPos(b, ITEMS[b.type].stages[0].spots[n]));
    return true;
  }
  // a rectangle just outside the plate; guests walk along its edge to reach their spot
  function rim(b) { const m = 0.16; return { x0: b.i - m, y0: b.j - m, x1: b.i + b.n + m, y1: b.j + b.n + m }; }
  function rimPoint(r, x, y) {       // nearest point on the rectangle's edge
    const inside = x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
    if (!inside) return [U.clamp(x, r.x0, r.x1), U.clamp(y, r.y0, r.y1)];
    const d = [x - r.x0, r.x1 - x, y - r.y0, r.y1 - y], m = Math.min(...d);
    return m === d[0] ? [r.x0, y] : m === d[1] ? [r.x1, y] : m === d[2] ? [x, r.y0] : [x, r.y1];
  }
  function rimT(r, x, y) {
    const w = r.x1 - r.x0, h = r.y1 - r.y0, e = 1e-6;
    if (Math.abs(y - r.y0) < e) return x - r.x0;
    if (Math.abs(x - r.x1) < e) return w + (y - r.y0);
    if (Math.abs(y - r.y1) < e) return w + h + (r.x1 - x);
    return 2 * w + h + (r.y1 - y);
  }
  function rimRoute(r, a, b) {
    const w = r.x1 - r.x0, h = r.y1 - r.y0, L = 2 * (w + h);
    const ta = rimT(r, a[0], a[1]), tb = rimT(r, b[0], b[1]), fwd = ((tb - ta + L) % L) <= L / 2;
    const corners = [[0, r.x0, r.y0], [w, r.x1, r.y0], [w + h, r.x1, r.y1], [2 * w + h, r.x0, r.y1]];
    const out = [], d = fwd ? (tb - ta + L) % L : (ta - tb + L) % L;
    const list = corners.map(([t, x, y]) => [fwd ? (t - ta + L) % L : (ta - t + L) % L, x, y]).filter(([q]) => q > 1e-6 && q < d - 1e-6).sort((p, q) => p[0] - q[0]);
    for (const [, x, y] of list) out.push([x, y, 0]);
    return out;
  }
  // route from where the guest is to p: onto the rim, around it, then onto the plate
  function rimPath(b, fx, fy, p) {
    const r = rim(b), a = rimPoint(r, fx, fy), e = rimPoint(r, p[0], p[1]);
    return [[a[0], a[1], 0], ...rimRoute(r, a, e), [e[0], e[1], 0], [p[0], p[1], p[2]]];
  }
  function walkTo(g, p, direct, via) {
    const u = g.use;
    let wp;
    if (direct) wp = [[p[0], p[1], p[2]]];
    else if (via) wp = [via, ...rimPath(u.b, via[0], via[1], p)];
    else wp = rimPath(u.b, g.x, g.y, p);
    u.wp = wp; u.wi = 0; u.fz = g.z; u.t = 0;
  }
  function release(g) { const u = g.use; if (u && u.b.taken) delete u.b.taken[u.stage + ":" + u.spot]; }
  function endUse(g) {
    const u = g.use; release(g);
    g.use = null; g.z = 0; g.hidden = false; g.goal = null;
    if (u) { const k = u.k; g.ti = g.pi = k % N; g.tj = g.pj = (k / N) | 0; g.x = g.ti + 0.5; g.y = g.tj + 0.5; }
    g.p = 1;
  }
  function useUpdate(g, dt) {
    const u = g.use, b = u.b, it = ITEMS[b.type], st = it.stages[u.stage];
    u.t += dt;
    if (u.ph === "in" || u.ph === "out") {
      let left = dt * g.speed * 0.9;
      while (left > 0 && u.wi < u.wp.length) {
        const [tx, ty, tz] = u.wp[u.wi], dx = tx - g.x, dy = ty - g.y, l = Math.hypot(dx, dy);
        if (l > 1e-4) { g.dir = dirOf(dx, dy); g.moving = true; }
        if (l <= left) { g.x = tx; g.y = ty; g.z = tz; left -= l; u.wi++; u.fz = tz; continue; }
        g.x += (dx / l) * left; g.y += (dy / l) * left;
        g.z = tz + (u.fz - tz) * Math.max(0, Math.min(1, (l - left) / Math.max(l, 1e-4)));     // height changes along the segment
        left = 0;
      }
      g.ap += dt * g.speed * 4.2;
      if (u.wi < u.wp.length) return;
      if (u.ph === "out") { endUse(g); return; }
      u.ph = "stay"; u.t = 0;
      // face the building while using it
      g.dir = dirOf(b.i + b.n / 2 - g.x, b.j + b.n / 2 - g.y);
      if (st.view) g.dir = (Math.random() * 4) | 0;
      if (st.hide) g.hidden = true;
      if (st.pay) {
        const price = it.price;
        if (g.money < price) { think(g, "I can't afford that."); release(g); g.hidden = false; goOut(g); return; }
        g.money -= price; earn(price, it.shop ? "shops" : "rides"); b.served++; b.income = (b.income || 0) + price;
        if (Sim.onEvent) Sim.onEvent("coin", { x: g.x, y: g.y, z: g.z, v: price });
        if (it.shop) { g[it.shop] = 0; g.joy = Math.min(100, g.joy + (it.joy || 4)); }
        if (it.attr) { g.did[it.attr] = 1; g.joy = Math.min(100, g.joy + (it.joy || 5)); }
        if (st.view) lookAround(g, 11);
      }
      return;
    }
    if (u.ph === "stay" && u.t >= st.t) {
      g.hidden = false;
      const next = it.stages[u.stage + 1];
      if (next) {
        const n = freeSpot(b, u.stage + 1);
        if (n >= 0) { release(g); u.stage++; u.spot = n; b.taken[u.stage + ":" + n] = g; u.ph = "in"; walkTo(g, spotPos(b, next.spots[n]), next.direct); return; }
      }
      release(g);
      if (it.litter && Math.random() < 0.4) dropLitter(u.k);
      goOut(g);
    }
  }
  // litter lands on the path unless there is a bin (bench) close by
  function dropLitter(k) {
    const i = k % N, j = (k / N) | 0;
    for (const b of S.buildings) if (b.type === "bench" && Math.abs(b.i - i) <= 3 && Math.abs(b.j - j) <= 3) return;
    if (S.path[k] && !S.pier[k]) S.litter[k] = Math.min(3, S.litter[k] + 1);
  }
  function goOut(g) {
    const u = g.use, b = u.b; u.ph = "out";
    if (g.z > 0) { const s0 = spotPos(b, ITEMS[b.type].stages[0].spots[0]); walkTo(g, [u.ax, u.ay, 0], false, [s0[0], s0[1], 0]); }   // down the stairs first
    else walkTo(g, [u.ax, u.ay, 0]);
  }
  function lookAround(g, r) {
    for (const d of S.dinos) {
      if (d.state === "crate" || d.dead || d.escaped || U.dist2(d.x, d.y, g.x, g.y) > r * r) continue;
      if (!g.seen[d.sp]) { g.seen[d.sp] = 1; g.joy = Math.min(100, g.joy + SPECIES[d.sp].attr * 0.9); if (Math.random() < 0.5) think(g, `What a view – a ${SPECIES[d.sp].name}!`); }
    }
  }
  function arrive(g, k) {
    const i = k % N, j = (k / N) | 0;
    // choose goal
    if (g.st !== "flee" && g.st !== "leave") {
      if (g.t > g.stay || g.joy < 12) { g.st = "leave"; g.goal = "exit"; if (g.joy < 12) think(g, "This park is boring."); }
      else if (!g.goal) {
        const worst = NEEDS.reduce((a, b) => (g[a] > g[b] ? a : b));
        const by = NEEDS.find((n) => g[n] > 50 && S.fields[n][k] >= 0 && S.fields[n][k] < 7);      // on the way: saves walking back later
        const way = S.fields[worst][k];
        if (by) g.goal = by;
        else if (g[worst] > 65) {
          if (way >= 0) g.goal = worst;
          else if (g.thT <= 0) { think(g, worst === "hunger" ? "I'm hungry – no food here!" : worst === "thirst" ? "I'm so thirsty!" : "Where are the restrooms?"); g.joy -= 4; }
        } else {
          // attractions: once per visit, now and then; children love playgrounds and the petting zoo
          const kid = g.v === 2 || g.v === 3;
          for (const a of shuffled(ATTRS)) {
            if (g.did[a] || !S.fields[a] || S.fields[a][k] < 0) continue;
            const near = Math.min(1, 64 / (S.fields[a][k] + 1) ** 2);      // mostly what they come across on their way
            if (Math.random() < (kid && (a === "play" || a === "petting") ? 0.3 : 0.09) * near) { g.goal = a; break; }
          }
        }
      }
    }
    const f = g.goal && S.fields[g.goal];
    if (f && f[k] === 0) {
      if (g.goal === "exit") { g.st = "wait"; g.wx = U.rand(-0.35, 0.25); g.wy = U.rand(-0.3, 0.3); g.x = i + 0.5 + g.wx; g.y = j + 0.5 + g.wy; return; }
      // use the adjacent shop or attraction
      const b = S.buildings.find((b) => ITEMS[b.type] && (ITEMS[b.type].shop === g.goal || ITEMS[b.type].attr === g.goal) && accessTiles(b.i, b.j, b.n).includes(k));
      if (b) {
        if (startUse(g, b)) return;
        g.st = "queue"; g.queue = b; g.qT = 10; return;
      }
      g.goal = null;
    }
    let next = null;
    if (f && f[k] > 0) {
      const opts = NB.map(([di, dj]) => [i + di, j + dj]).filter(([x, y]) => inMap(x, y) && f[idx(x, y)] === f[k] - 1);
      if (opts.length) next = U.pick(opts);
    }
    if (f) g.route = null;
    if (!next && g.st === "walk") {
      if (f) g.goal = null;
      if (!g.route && g.linger-- <= 0) { stroll(g, k); g.linger = 8 + ((Math.random() * 12) | 0); }      // look around there before going on
      if (g.route) {
        const n = g.route.pop(), x = n % N, y = (n / N) | 0;
        if (!g.route.length) g.route = null;
        if (S.path[n] && Math.abs(x - i) + Math.abs(y - j) === 1) next = [x, y]; else g.route = null;
      }
    }
    if (!next) {
      if (f) g.goal = null;
      let opts = NB.map(([di, dj]) => [i + di, j + dj]).filter(([x, y]) => inMap(x, y) && S.path[idx(x, y)]);
      if (opts.length > 1) opts = opts.filter(([x, y]) => x !== g.fi || y !== g.fj);
      if (!opts.length) { next = [i, j]; }
      else {
        // prefer going straight on, and paths towards viewing platforms or dinosaurs
        const sx = i - g.fi, sy = j - g.fj;
        const straight = opts.find(([x, y]) => x - i === sx && y - j === sy);
        next = straight && Math.random() < 0.6 ? straight : U.pick(opts);
      }
    }
    g.fi = i; g.fj = j; g.ti = next[0]; g.tj = next[1];
    if (next[0] === i && next[1] === j) g.p = 0.5;
  }
  // guests look at dinosaurs, feel danger, enjoy plants
  function guestSenses(g) {
    if (g.hidden || g.st === "gone") return;
    let view = g.z > 10 ? 11 : 4.5;
    let fun = 0;
    for (const d of S.dinos) {
      if (d.state === "crate" || d.dead) continue;
      const dd = U.dist2(d.x, d.y, g.x, g.y);
      if (d.escaped) { if (d.state !== "sleep" && dd < (SPECIES[d.sp].diet === "c" ? 36 : 12)) scare(g, false); continue; }
      if (dd < view * view) {
        const a = SPECIES[d.sp].attr;
        if (!g.seen[d.sp]) { g.seen[d.sp] = 1; g.joy = Math.min(100, g.joy + a * 0.9); if (Math.random() < 0.3) think(g, `Wow, a ${SPECIES[d.sp].name}!`); }
        fun = Math.max(fun, a * 0.03);
      }
    }
    // plants and benches nearby
    let nice = 0, dirt = 0;
    const gi = g.x | 0, gj = g.y | 0;
    for (let y = gj - 2; y <= gj + 2; y++) for (let x = gi - 2; x <= gi + 2; x++) if (inMap(x, y)) {
      const k = idx(x, y);
      if (S.deco[k]) nice += 0.004;
      if (S.occ[k]) { const b = byId(S.occ[k]), it = b && ITEMS[b.type]; if (it && it.aura) nice += 0.012 * it.aura; }
      if (Math.abs(x - gi) <= 1 && Math.abs(y - gj) <= 1) dirt += S.litter[k];
    }
    if (dirt) { nice -= 0.04 * dirt; if (dirt > 2 && g.thT <= 0 && Math.random() < 0.2) think(g, "This park is dirty!"); }
    if (S.storm > 0) { nice -= 0.05; if (g.thT <= 0 && Math.random() < 0.05) think(g, "Oh no, it's pouring!"); }
    const crowd = S.guests.length > 60 ? (S.guests.length - 60) * 0.0006 : 0;
    g.joy = U.clamp(g.joy + fun + Math.min(0.16, nice) - (0.12 + crowd) * g.pace - (g.hunger > 85 || g.thirst > 85 || g.bladder > 90 ? 0.4 : 0), 0, 100);
    if (Object.keys(g.seen).length === 0 && g.t > DAY * 2 && g.thT <= 0) think(g, "I came to see dinosaurs!");
  }

  /* ---------- the park day by day ---------- */
  function rating() {
    regionStats();
    let score = 0; const kinds = new Set();
    for (const d of S.dinos) if (!d.dead && d.state !== "crate" && !d.escaped) { score += SPECIES[d.sp].attr * (0.6 + 0.4 * Math.min(1, d.comfort / 70)); kinds.add(d.sp); }
    S.dinoScore = score * (1 + 0.2 * Math.max(0, kinds.size - 1));
    const base = Math.min(3, S.dinoScore / 45);
    const satAdj = U.clamp((S.sat - 50) / 22, -1.5, 2);
    const safety = Math.min(2.5, S.incidents * 0.6);
    const raw = U.clamp(base + satAdj - safety, 0, 5);
    S.starsRaw = raw;
    S.stars = Math.round(raw * 2) / 2;
  }
  function parkValue() {
    let v = 0;
    for (const b of S.buildings) v += ITEMS[b.type] ? ITEMS[b.type].cost : 0;
    for (const d of S.dinos) if (!d.dead) v += SPECIES[d.sp].price;
    for (let k = 0; k < NN; k++) { if (S.fence[k]) v += S.fence[k] === 2 ? 75 : 25; if (S.path[k]) v += 12; }
    return v;
  }
  function endOfMonth() {
    let up = 0;
    for (const d of S.dinos) if (!d.dead) up += SPECIES[d.sp].upkeep;
    for (const b of S.buildings) if (ITEMS[b.type]) up += ITEMS[b.type].upkeep || 0;
    if (S.opts.upkeep !== false) pay(up, "upkeep");
    let wages = 0; for (const p of S.staff) wages += STAFF[p.role].wage;
    if (wages) pay(wages, "staff");
    S.lastFin = S.fin; S.lastFin.month = S.month; S.fin = newFin();
    S.month++;
    newMonthEvents();
    if (Sim.onMonth) Sim.onMonth(S.lastFin);
    if (S.sandbox) return;            // the sandbox never ends
    if (S.campaign) {
      if (!S.won && S.month >= S.monthsLimit) S.over = "failed";
      else if (S.money < -5000) { if (S.broke) S.over = "failed"; else { S.broke = true; news("Your park is deep in debt! Earn money within a month or the island closes.", null, null, "alarm"); } }
      else S.broke = false;
      return;
    }
    if (S.month >= SEASON) { S.over = "season"; return; }
    if (S.money < -5000) { if (S.broke) S.over = "broke"; else { S.broke = true; news("Your park is deep in debt! Earn money within a month or the island closes.", null, null, "alarm"); } }
    else S.broke = false;
  }
  function update(dt) {
    if (S.dirty) recalc();
    S.t += dt; S.dayT += dt;
    if (S.dayT >= DAY) { S.dayT -= DAY; S.day++; S.incidents = Math.max(0, S.incidents - 0.25); newDay(); if (S.day % MONTH_DAYS === 0) endOfMonth(); }
    // once per second: rating, comfort, senses, arrivals
    S.secT = (S.secT || 0) + dt;
    if (S.secT >= 1) {
      S.secT -= 1;
      rating();
      S.value = parkValue();
      for (const g of S.guests) guestSenses(g);
      if (S.campaign && !S.won && !S.over) { const gs = goals(); S.goalState = gs; if (gs.length && gs.every((g) => g.done)) { S.won = true; S.over = "won"; } }
      for (const k in S.thoughts) { S.thoughts[k] *= 0.985; if (S.thoughts[k] < 0.2) delete S.thoughts[k]; }
    }
    // arrivals: more stars, more guests; a fair fee keeps them coming
    const fair = 12 + S.stars * 9, feeF = U.clamp(1.5 - 0.5 * S.fee / fair, 0.1, 1.6);
    const want = (10 + S.stars * 40 + S.dinoScore * 0.4) * feeF;
    S.wantGuests = want;
    ferry(dt, want);
    for (const d of S.dinos) dinoUpdate(d, dt);
    separate(dt);
    if (S.dinos.some((d) => d.dead)) S.dinos = S.dinos.filter((d) => !d.dead);
    for (const g of S.guests) guestUpdate(g, dt);
    for (const p of S.staff) staffUpdate(p, dt);
    if (S.staff.some((p) => p.gone)) S.staff = S.staff.filter((p) => !p.gone);
    research(dt);
    events(dt);
    if (S.guests.some((g) => g.st === "gone")) S.guests = S.guests.filter((g) => g.st !== "gone");
    for (const n of S.news) n.t += dt;
  }
  // the ferry: arrives, unloads new guests, takes the waiting ones home, sails off
  function ferry(dt, want) {
    const b = S.boat, e = S.entrance, dockX = e.pi - 0.9;
    const far = Math.max(1, (N + 4 - dockX) / 18);         // it comes from beyond the map, faster if that is far away
    b.t -= dt; b.moving = 0;
    switch (b.st) {
      case "away":
        if (b.t <= 0) { b.st = "arrive"; b.x = dockX + 18 * far; b.view = "b"; b.load = U.clamp(Math.round(want - S.guests.length), 0, 16); if (want > S.guests.length + 1) b.load = Math.max(b.load, 3); }
        break;
      case "arrive": {
        const d = b.x - dockX, v = Math.max(0.5, Math.min(3.2 * far, d * 0.6));
        b.x -= v * dt; b.moving = v;
        if (b.x <= dockX + 0.01) { b.x = dockX; b.st = "docked"; b.t = 3.5; b.spawnT = 0.6; if (Sim.onEvent) Sim.onEvent("horn", b); }
        break;
      }
      case "docked":
        if (b.load > 0 && (b.spawnT -= dt) <= 0) { spawnGuest(); b.load--; b.spawnT = 0.3; b.t = Math.max(b.t, 1.5); }
        if (b.t <= 0 && b.load <= 0) { b.st = "back"; b.t = 0; }
        break;
      case "back":       // reverse out of the berth, turn, then sail away
        b.x += 1.2 * dt; b.moving = 1.2;
        if (b.x > dockX + 3) { b.st = "leave"; b.view = "f"; }
        break;
      case "leave":
        b.x += 3.4 * far * dt; b.moving = 3.4 * far;
        if (b.x > dockX + 22 * far) { b.st = "away"; b.t = U.rand(4, 7) / (1 + S.stars * 0.25); }
        break;
    }
  }

  /* ---------- staff: rangers, cleaners, security, vets ---------- */
  const staffWalk = (k) => S.terr[k] && !S.occ[k];          // staff use service gates in the fences
  function staffRoute(fromK, goal, maxN = 20000) {
    if (goal(fromK)) return [];
    const prev = new Int32Array(NN).fill(-2), q = [fromK]; prev[fromK] = -1;
    for (let h = 0; h < q.length && h < maxN; h++) {
      const k = q[h], i = k % N, j = (k / N) | 0;
      for (const [di, dj] of NB) {
        const x = i + di, y = j + dj;
        if (!inMap(x, y)) continue;
        const n = idx(x, y);
        if (prev[n] !== -2 || !staffWalk(n)) continue;
        prev[n] = k;
        if (goal(n)) { const p = []; let c = n; while (c !== fromK) { p.push(c); c = prev[c]; } return p.reverse(); }
        q.push(n);
      }
    }
    return null;
  }
  function aroundTiles(b, test = staffWalk) {
    const out = [];
    for (let y = b.j - 1; y <= b.j + b.n; y++) for (let x = b.i - 1; x <= b.i + b.n; x++) if (inMap(x, y) && test(idx(x, y))) out.push(idx(x, y));
    return out;
  }
  function hire(role) {
    const st = STAFF[role], homes = S.buildings.filter((b) => b.type === st.at);
    if (!homes.length) return { ok: false, why: `Build a ${ITEMS[st.at].name} first` };
    if (S.staff.filter((p) => p.role === role).length >= 4 * homes.length) return { ok: false, why: `Room for 4 per ${ITEMS[st.at].name}` };
    const b = U.pick(homes), ring = aroundTiles(b);
    if (!ring.length) return { ok: false, why: "The station has no free ground around it" };
    const k = U.pick(ring);
    S.staff.push({ id: S.nextId++, role, x: (k % N) + 0.5, y: ((k / N) | 0) + 0.5, dir: 0, ap: 0, home: b.id, t: 0.5, path: null, task: null, work: 0 });
    return { ok: true };
  }
  function fire(role) {
    const list = S.staff.filter((p) => p.role === role);
    if (!list.length) return;
    const p = list[list.length - 1]; release2(p);
    S.staff.splice(S.staff.indexOf(p), 1);
  }
  function release2(p) {
    const t = p.task; p.task = null;
    if (!t) return;
    if (t.b && t.b.claim === p.id) t.b.claim = 0;
    if (t.d && t.d.claim === p.id) t.d.claim = 0;
    if (t.k != null && S.claims) S.claims.delete(t.k);
  }
  function staffGo(p, path, task) { p.path = path; p.pi = 0; p.task = task; }
  function staffThink(p) {
    const k = idx(U.clamp(p.x | 0, 0, N - 1), U.clamp(p.y | 0, 0, N - 1));
    S.claims = S.claims || new Set();
    if (p.role === "ranger") {
      const feeders = S.buildings.filter((b) => ITEMS[b.type] && ITEMS[b.type].feeder && b.stock <= 4 && !b.claim).sort((a, b) => U.dist2(a.i, a.j, p.x, p.y) - U.dist2(b.i, b.j, p.x, p.y));
      for (const b of feeders) { const ring = new Set(aroundTiles(b)); const path = staffRoute(k, (n) => ring.has(n)); if (path) { b.claim = p.id; staffGo(p, path, { type: "feed", b }); return; } }
      let best = -1, bd = 1e9;
      for (let f = 0; f < NN; f++) if (S.fence[f] && !S.claims.has(f)) {
        const max = S.fence[f] === 2 ? ITEMS.fence_s.hp : ITEMS.fence_w.hp;
        if (S.fhp[f] < max * 0.6) { const dd = U.dist2(f % N, (f / N) | 0, p.x, p.y); if (dd < bd) { bd = dd; best = f; } }
      }
      if (best >= 0) { const path = staffRoute(k, (n) => n === best); if (path) { S.claims.add(best); staffGo(p, path, { type: "fence", k: best }); return; } }
    } else if (p.role === "cleaner") {
      const path = staffRoute(k, (n) => S.litter[n] > 0 && !S.claims.has(n), 6000);
      if (path) { const t = path.length ? path[path.length - 1] : k; S.claims.add(t); staffGo(p, path, { type: "litter", k: t }); return; }
    } else if (p.role === "vet") {
      const d = S.dinos.filter((d) => d.sick && !d.dead && d.state !== "crate" && !d.claim).sort((a, b) => U.dist2(a.x, a.y, p.x, p.y) - U.dist2(b.x, b.y, p.x, p.y))[0];
      if (d) { const dk2 = dk(d); const path = staffRoute(k, (n) => Math.abs((n % N) - (dk2 % N)) <= 1 && Math.abs(((n / N) | 0) - ((dk2 / N) | 0)) <= 1); if (path) { d.claim = p.id; staffGo(p, path, { type: "vet", d }); return; } }
    } else if (p.role === "guard") {
      const d = S.dinos.filter((d) => d.escaped && d.state !== "crate" && d.state !== "sleep" && !d.dead).sort((a, b) => U.dist2(a.x, a.y, p.x, p.y) - U.dist2(b.x, b.y, p.x, p.y))[0];
      if (d) {
        if (U.dist2(d.x, d.y, p.x, p.y) < 14) { p.task = { type: "dart", d }; p.work = 1.4; p.dir = dirOf(d.x - p.x, d.y - p.y); return; }
        const dk2 = dk(d); const path = staffRoute(k, (n) => U.dist2((n % N) + 0.5, ((n / N) | 0) + 0.5, d.x, d.y) < 9);
        if (path) { staffGo(p, path.slice(0, 6), null); return; }
      }
    }
    // nothing to do: stroll near the station
    const home = byId(p.home);
    if (home && Math.random() < 0.5) {
      const tx = U.clamp(home.i + ((Math.random() * 9) | 0) - 3, 0, N - 1), ty = U.clamp(home.j + ((Math.random() * 9) | 0) - 3, 0, N - 1), tk = idx(tx, ty);
      if (staffWalk(tk)) { const path = staffRoute(k, (n) => n === tk, 800); if (path) staffGo(p, path, null); }
    }
    p.t = U.rand(1.5, 3.5);
  }
  function staffUpdate(p, dt) {
    p.moving = false;
    if (!S.buildings.some((b) => b.id === p.home)) {     // the station was demolished: the job ends
      const other = S.buildings.find((b) => b.type === STAFF[p.role].at);
      if (other) p.home = other.id; else { release2(p); p.gone = true; return; }
    }
    if (p.work > 0) {
      p.work -= dt;
      const t = p.task;
      if (p.work <= 0 && t) {
        if (t.type === "feed" && S.buildings.includes(t.b)) { const meal = ITEMS[t.b.type].feeder === "c" ? 35 : 15; pay((12 - t.b.stock) * meal, "food"); t.b.stock = 12; }
        if (t.type === "fence" && S.fence[t.k]) { const it = S.fence[t.k] === 2 ? ITEMS.fence_s : ITEMS.fence_w; pay(Math.ceil(it.cost * 0.25), "build"); S.fhp[t.k] = it.hp; }
        if (t.type === "litter") S.litter[t.k] = 0;
        if (t.type === "vet" && !t.d.dead && U.dist2(t.d.x, t.d.y, p.x, p.y) < 4) { t.d.sick = false; t.d.health = Math.min(100, t.d.health + 30); news(`A vet cured the ${SPECIES[t.d.sp].name}.`, t.d.x, t.d.y); }
        if (t.type === "dart" && t.d.escaped && t.d.state !== "sleep" && !t.d.dead) { if (dart(t.d) && Sim.onEvent) Sim.onEvent("dart", t.d); }
        release2(p); p.t = 0.3;
      }
      return;
    }
    if (p.path) {
      if (p.task && p.task.type === "vet" && (p.task.d.dead || !p.task.d.sick)) { release2(p); p.path = null; return; }
      let left = dt * (p.role === "guard" ? 2.2 : 1.5);
      while (left > 0 && p.path && p.pi < p.path.length) {
        const k = p.path[p.pi];
        if (!staffWalk(k)) { p.path = null; release2(p); break; }
        const tx = (k % N) + 0.5, ty = ((k / N) | 0) + 0.5, dx = tx - p.x, dy = ty - p.y, l = Math.hypot(dx, dy);
        if (l > 1e-4) { p.dir = dirOf(dx, dy); p.moving = true; }
        if (l <= left) { p.x = tx; p.y = ty; left -= l; p.pi++; } else { p.x += (dx / l) * left; p.y += (dy / l) * left; left = 0; }
      }
      p.ap += dt * 4.6;
      if (p.path && p.pi >= p.path.length) {
        p.path = null;
        const t = p.task;
        if (t) {
          if (t.type === "vet" && U.dist2(t.d.x, t.d.y, p.x, p.y) > 4) { release2(p); p.t = 0; return; }   // it walked away
          p.work = t.type === "feed" ? 3 : t.type === "fence" ? 4 : t.type === "vet" ? 4 : 1.5;
          if (t.type === "vet") p.dir = dirOf(t.d.x - p.x, t.d.y - p.y);
        }
      }
      return;
    }
    if ((p.t -= dt) <= 0) staffThink(p);
  }

  /* ---------- research: fossil expeditions raise the DNA of a species ---------- */
  function expCost(sp) { return Math.round((1500 + SPECIES[sp].price * 0.12) / 100) * 100; }
  function expedition(sp) {
    const labs = S.buildings.filter((b) => b.type === "lab").length;
    if (!labs) return { ok: false, why: "Build a research lab first" };
    if (S.exped) return { ok: false, why: "An expedition is already out" };
    if (!avail(sp)) return { ok: false, why: `Comes with island ${SPECIES[sp].lv}` };
    if (S.dna[sp] >= 100) return { ok: false, why: "The genome is complete" };
    const c = expCost(sp);
    if (c > S.money) return { ok: false, why: "Not enough money" };
    pay(c, "other");
    S.exped = { sp, t: DAY * 3 / Math.min(2, labs), total: DAY * 3 / Math.min(2, labs) };
    return { ok: true, cost: c };
  }
  function research(dt) {
    const e = S.exped;
    if (!e) return;
    if ((e.t -= dt) > 0) return;
    const gain = Math.round(U.rand(16, 30));
    S.dna[e.sp] = Math.min(100, S.dna[e.sp] + gain);
    news(`The expedition found ${SPECIES[e.sp].name} fossils: DNA ${Math.floor(S.dna[e.sp])}%${S.dna[e.sp] >= 50 ? " – ready to hatch!" : ""}`, null, null, "info");
    S.exped = null;
  }

  /* ---------- events: storms, sickness, a VIP, donations ---------- */
  function events(dt) {
    if (S.storm > 0) {
      S.storm -= dt; S.power = false;
      S.stormT = (S.stormT || 0) - dt;
      if (S.stormT <= 0) {
        S.stormT = 0.5;
        const fences = []; for (let k = 0; k < NN; k++) if (S.fence[k]) fences.push(k);
        if (fences.length && Math.random() < 0.6) {
          const f = U.pick(fences); S.fhp[f] -= U.rand(4, 16);
          if (S.fhp[f] <= 0) { S.fence[f] = 0; S.fhp[f] = 0; S.mapVer++; recalc(); news("The storm broke a fence!", f % N, (f / N) | 0, "warn"); }
        }
      }
      if (S.storm <= 0) { S.power = true; news("The storm is over – the steel fences have power again."); }
    }
    if (S.vip) {
      if ((S.vip.t -= dt) <= 0) {
        if (S.stars >= 3) { earn(6000, "other"); S.sat = Math.min(100, S.sat + 6); news("The travel writer loved your park: +$6,000 and more visitors!", null, null, "info"); }
        else { S.sat = Math.max(0, S.sat - 8); news("The travel writer was not impressed – guests are less happy.", null, null, "warn"); }
        S.vip = null;
      }
    }
  }
  function newDay() {
    if (S.demo || !avail("vet")) return;     // no illnesses before the vet clinic is available
    // sickness: low DNA and unhappy animals get sick more often
    for (const d of S.dinos) {
      if (d.sick || d.dead || d.state === "crate") continue;
      const p = 0.006 * (1.6 - S.dna[d.sp] / 100) * (d.comfort < 50 ? 2 : 1);
      if (Math.random() < p) { d.sick = true; news(`A ${SPECIES[d.sp].name} is sick – a vet can cure it.`, d.x, d.y, "warn"); }
    }
  }
  function newMonthEvents() {
    if (S.demo || S.month < 1) return;
    if (S.storm <= 0 && Math.random() < 0.3) { S.storm = DAY * 1.5; news("A tropical storm hits the island! Steel fences lose power.", null, null, "warn"); if (Sim.onEvent) Sim.onEvent("storm"); }
    if (!S.vip && S.month >= 2 && Math.random() < 0.25) { S.vip = { t: DAY * 3 }; news("A famous travel writer visits the park for three days!", null, null, "info"); }
    if (S.stars >= 2.5 && Math.random() < 0.2) { const v = Math.round(U.rand(30, 80)) * 100; earn(v, "other"); news(`A dinosaur fan donated $${U.fmt(v)} to the park!`, null, null, "info"); }
  }

  /* ---------- campaign goals ---------- */
  function goals() {
    if (!S.campaign) return [];
    const L = LEVELS[S.level], live = S.dinos.filter((d) => !d.dead && d.state !== "crate");
    const kinds = new Set(live.map((d) => d.sp));
    return L.goals.map(([t, v]) => {
      switch (t) {
        case "stars": return { text: `Rating of ${v} stars`, done: S.stars >= v, cur: `${S.stars.toFixed(1)}` };
        case "species": return { text: `${v} different species`, done: kinds.size >= v, cur: `${kinds.size}` };
        case "guests": return { text: `${v} guests in the park`, done: S.guests.length >= v, cur: `${S.guests.length}` };
        case "has": return { text: `Show a ${SPECIES[v].name}`, done: kinds.has(v), cur: kinds.has(v) ? "✔" : "–" };
        case "value": return { text: `Park value $${U.fmt(v)}`, done: S.value >= v, cur: `$${U.fmt(S.value)}` };
        case "money": return { text: `$${U.fmt(v)} in the bank`, done: S.money >= v, cur: `$${U.fmt(S.money)}` };
        case "income": { const f = S.lastFin, inc = f ? f.entry + f.shops + f.rides : 0; return { text: `Monthly income $${U.fmt(v)}`, done: inc >= v, cur: `$${U.fmt(inc)}` }; }
      }
      return { text: t, done: false, cur: "" };
    });
  }

  /* ---------- saving ---------- */
  const b64 = (u8) => { let str = ""; for (let i = 0; i < u8.length; i += 8192) str += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(str); };
  const unb64 = (str) => { const t = atob(str), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  function serialize() {
    const hp = new Uint16Array(NN); for (let k = 0; k < NN; k++) hp[k] = Math.max(0, Math.round(S.fhp[k]));
    const pick = (o, keys) => { const r = {}; for (const k of keys) if (o[k] !== undefined) r[k] = o[k]; return r; };
    return JSON.stringify({
      v: 1, N, seed: S.seed, opts: S.opts, level: S.level, t: S.t, day: S.day, month: S.month, dayT: S.dayT,
      money: S.money === Infinity ? "inf" : S.money, fee: S.fee, sat: S.sat, incidents: S.incidents, guestsTotal: S.guestsTotal, nextId: S.nextId,
      fin: S.fin, lastFin: S.lastFin, thoughts: S.thoughts, dna: S.dna, exped: S.exped, stepsDone: S.stepsDone, storm: S.storm, vip: S.vip, won: S.won,
      terr: b64(S.terr), path: b64(S.path), fence: b64(S.fence), deco: b64(S.deco), pier: b64(S.pier), fixed: b64(S.fixed), litter: b64(S.litter), fhp: b64(new Uint8Array(hp.buffer)),
      buildings: S.buildings.map((b) => pick(b, ["id", "type", "i", "j", "n", "flip", "fixed", "served", "income", "stock"])),
      dinos: S.dinos.filter((d) => !d.dead).map((d) => Object.assign(pick(d, ["id", "sp", "x", "y", "dir", "hunger", "stress", "age", "home", "escaped", "health", "sick"]), { state: d.state === "crate" || d.state === "sleep" ? d.state : "idle", t: d.state === "sleep" ? d.t : 1 })),
      staff: S.staff.map((p) => pick(p, ["id", "role", "x", "y", "home"])),
      saved: Date.now(),
    });
  }
  function load(str) {
    const D = JSON.parse(str);
    newPark(D.seed, Object.assign({}, D.opts, D.level != null ? { level: D.level } : {}));
    if (N !== D.N) throw new Error("map size");
    for (const k of ["terr", "path", "fence", "deco", "pier", "fixed", "litter"]) S[k].set(unb64(D[k]));
    const hp = new Uint16Array(unb64(D.fhp).buffer); for (let k = 0; k < NN; k++) S.fhp[k] = hp[k];
    S.buildings = []; S.occ.fill(0);
    for (const b of D.buildings) {
      const nb = Object.assign({ served: 0 }, b);
      for (let y = b.j; y < b.j + b.n; y++) for (let x = b.i; x < b.i + b.n; x++) S.occ[idx(x, y)] = b.id;
      S.buildings.push(nb);
    }
    const gate = S.buildings.find((b) => b.type === "entrance");
    if (gate) setEntrance(gate.i, gate.j + 1);             // parks from older versions have it in the corner of the map
    S.dinos = [];
    for (const d of D.dinos) { const nd = addDino(d.sp, d.x, d.y); Object.assign(nd, d); nd.path = null; }
    S.staff = D.staff.map((p) => Object.assign({ dir: 0, ap: 0, t: 1, path: null, task: null, work: 0 }, p));
    Object.assign(S, { t: D.t, day: D.day, month: D.month, dayT: D.dayT, money: D.money === "inf" ? Infinity : D.money, fee: D.fee, sat: D.sat, incidents: D.incidents, guestsTotal: D.guestsTotal,
      nextId: D.nextId, fin: D.fin, lastFin: D.lastFin, thoughts: D.thoughts || {}, dna: Object.assign({}, S.dna, D.dna), exped: D.exped, stepsDone: D.stepsDone, storm: D.storm || 0, vip: D.vip, won: D.won });
    S.mapVer += 7; S.dirty = true; recalc(); S.value = parkValue();
    S.cam = { i: S.entrance.i - 8, j: S.entrance.j - 4 };
    return S;
  }
  function score() {
    S.value = parkValue();
    const money = S.money === Infinity ? 0 : S.money, left = S.campaign && S.won ? Math.max(0, S.monthsLimit - S.month) : 0;
    return Math.max(0, Math.round(money + S.value * 0.5 + S.stars * 10000 + S.guestsTotal * 10 + left * 5000));
  }

  // a small demo park for the title screen
  function demo() {
    newPark(424242);
    const e = S.entrance, cx = e.i - 12, cy = e.j - 9;
    for (let j = cy - 7; j <= cy + 7; j++) for (let i = cx - 8; i <= cx + 8; i++) { const k = idx(i, j); if (!S.occ[k]) { S.terr[k] = 1; S.deco[k] = U.hash(k, 5) < 0.08 ? U.pick([1, 4, 5]) : 0; } }
    for (let s = 0; s < 6; s++) { const k = idx(e.si - 9, e.sj - s); S.path[k] = 1; S.deco[k] = 0; }
    for (let j = cy - 4; j <= cy + 4; j++) for (let i = cx - 5; i <= cx + 5; i++) {
      const k = idx(i, j); S.deco[k] = 0; S.terr[k] = S.terr[k] || 1;
      if (j === cy - 4 || j === cy + 4 || i === cx - 5 || i === cx + 5) { S.fence[k] = 1; S.fhp[k] = 100; S.path[k] = 0; }
      else S.path[k] = 0;
    }
    S.terr[idx(cx + 2, cy - 2)] = 0; S.terr[idx(cx + 3, cy - 2)] = 0; S.terr[idx(cx + 2, cy - 1)] = 0;
    S.deco[idx(cx - 3, cy + 2)] = 2; S.deco[idx(cx - 4, cy - 2)] = 4; S.deco[idx(cx + 3, cy + 2)] = 1;
    placeObj("feed_h", cx - 2, cy, false);
    recalc();
    for (const [sp, x, y] of [["trike", -2, 1], ["trike", 1, 2], ["stego", 2, 0], ["stego", -1, -2]]) addDino(sp, cx + x + 0.5, cy + y + 0.5);
    S.cam = { i: cx + 1, j: cy + 1 };
    S.demo = true;
    return S;
  }

  Object.assign(Sim, { refill, hire, fire, expedition, expCost, goals, avail, serialize, load, newPark, demo, update, check, apply, footprint, dart, sellDino, comfortOf, recalc, score, byId, walkable, accessTiles, rating, setFee: (f) => { S.fee = U.clamp(f, 0, 80); } });
})(window.XA);
