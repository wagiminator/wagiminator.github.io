/* Aviation Strike: unit types, weapons and the four armies (2031).
   The unit list follows Aviation General; values are game abstractions in metres and seconds, not real data.
   mob: track | wheel | foot | air.  hp: hit points (infantry: men × 10).  armor: front armour factor (0 = soft).
   len/wid: length/width in metres (drawn 1.8× larger so units stay readable).  speed: m/s on Go ground.
   Weapons: r range (m), rl reload (s), hard/soft/air damage per shot, acc hit chance at half range,
   p projectile (shell, bullet, atgm, missile, sam, manpads, arty), am ammunition (missing = unlimited),
   gnd/air: may fire at ground/air targets, nlos: fires at anything spotted by a friend, ind: indirect, aoe: blast radius. */
"use strict";

(function (AS) {
  const W = {
    gun120: { name: "120 mm gun", r: 700, rl: 6, hard: 46, soft: 22, acc: 0.78, p: "shell", gnd: 1, sfx: "tankgun" },
    gun125: { name: "125 mm gun", r: 650, rl: 7, hard: 42, soft: 22, acc: 0.72, p: "shell", gnd: 1, sfx: "tankgun" },
    refleks: { name: "9M119 Refleks (gun-launched)", r: 950, minr: 450, rl: 16, hard: 42, soft: 8, acc: 0.7, p: "atgm", am: 4, gnd: 1, sfx: "atgm" },
    ac30: { name: "30 mm autocannon", r: 550, rl: 2.4, hard: 7, soft: 15, acc: 0.7, p: "bullet", gnd: 1, sfx: "autocannon" },
    spikeLR: { name: "Spike LR (MELLS)", r: 900, rl: 14, hard: 50, soft: 10, acc: 0.85, p: "atgm", am: 4, gnd: 1, sfx: "atgm" },
    bmp100: { name: "100 mm / 30 mm", r: 550, rl: 3, hard: 9, soft: 16, acc: 0.65, p: "bullet", gnd: 1, sfx: "autocannon" },
    arkan: { name: "Arkan ATGM", r: 800, rl: 15, hard: 40, soft: 10, acc: 0.75, p: "atgm", am: 4, gnd: 1, sfx: "atgm" },
    hmg: { name: "12.7 mm MG", r: 400, rl: 1.6, hard: 1, soft: 7, acc: 0.6, p: "bullet", gnd: 1, sfx: "mg" },
    rifle: { name: "Rifles, MG", r: 300, rl: 2, hard: 0.4, soft: 8, acc: 0.55, p: "bullet", gnd: 1, sfx: "rifle" },
    pzf3: { name: "Panzerfaust 3", r: 300, rl: 10, hard: 34, soft: 8, acc: 0.6, p: "atgm", am: 3, gnd: 1, sfx: "atgm" },
    mells: { name: "MELLS", r: 600, rl: 14, hard: 44, soft: 8, acc: 0.8, p: "atgm", am: 2, gnd: 1, sfx: "atgm" },
    rpg: { name: "RPG-29", r: 300, rl: 10, hard: 32, soft: 8, acc: 0.55, p: "atgm", am: 3, gnd: 1, sfx: "atgm" },
    verba: { name: "Verba MANPADS", r: 500, rl: 8, air: 60, acc: 0.6, p: "manpads", am: 2, air1: 1, sfx: "manpads" },
    stingerTeam: { name: "Stinger", r: 550, rl: 8, air: 60, acc: 0.6, p: "manpads", am: 2, air1: 1, sfx: "manpads" },
    how155: { name: "155 mm howitzer", r: 3200, minr: 300, rl: 9, hard: 26, soft: 34, acc: 1, p: "arty", am: 24, gnd: 1, ind: 1, aoe: 32, sfx: "howitzer" },
    gmlrs: { name: "GMLRS guided rockets", r: 4200, minr: 500, rl: 24, hard: 30, soft: 36, acc: 1, p: "arty", am: 12, salvo: 3, scatter: 0.35, gnd: 1, ind: 1, aoe: 30, sfx: "mlrs" },
    how152: { name: "152 mm howitzer", r: 3200, minr: 300, rl: 10, hard: 18, soft: 30, acc: 1, p: "arty", am: 24, gnd: 1, ind: 1, aoe: 32, sfx: "howitzer" },
    sky30: { name: "30 mm revolver cannon", r: 750, rl: 1.4, air: 22, hard: 3, soft: 10, acc: 0.7, p: "bullet", gnd: 1, air1: 1, sfx: "revolver" },
    pantsirGun: { name: "30 mm twin cannon", r: 650, rl: 1.6, air: 20, hard: 3, soft: 10, acc: 0.65, p: "bullet", gnd: 1, air1: 1, sfx: "revolver" },
    pantsirMsl: { name: "57E6 missile", r: 1100, rl: 4, air: 70, acc: 0.65, p: "sam", am: 12, air1: 1, sfx: "sam" },
    tor: { name: "9M338 missile", r: 1300, rl: 4, air: 75, acc: 0.7, p: "sam", am: 8, air1: 1, sfx: "sam" },
    pars: { name: "PARS 3 LR", r: 1000, rl: 4, hard: 55, soft: 12, acc: 0.85, p: "atgm", am: 8, gnd: 1, sfx: "heliatgm", popup: 1 },
    stinger: { name: "Stinger", r: 700, rl: 6, air: 70, acc: 0.7, p: "manpads", am: 4, air1: 1, sfx: "manpads" },
    spikeER2: { name: "Spike ER2", r: 1200, rl: 4, hard: 55, soft: 12, acc: 0.85, p: "atgm", am: 8, gnd: 1, nlos: 1, sfx: "heliatgm", popup: 1 },
    vikhr: { name: "Vikhr", r: 1000, rl: 4, hard: 50, soft: 12, acc: 0.8, p: "atgm", am: 12, gnd: 1, sfx: "heliatgm", popup: 1 },
    ka30: { name: "30 mm cannon", r: 600, rl: 2.2, hard: 6, soft: 15, acc: 0.6, p: "bullet", am: 30, gnd: 1, sfx: "chaingun", popup: 1 },
    door: { name: "Door gun", r: 300, rl: 1.5, hard: 0.5, soft: 6, acc: 0.5, p: "bullet", gnd: 1, sfx: "mg" },
    // Russia (later campaigns), the USA and China – the same scale as above
    tornado: { name: "9M544 300 mm rockets", r: 5000, minr: 800, rl: 30, hard: 30, soft: 40, acc: 1, p: "arty", am: 8, salvo: 2, scatter: 0.4, gnd: 1, ind: 1, aoe: 36, sfx: "mlrs" },
    ac25: { name: "25 mm Bushmaster", r: 500, rl: 2.2, hard: 6, soft: 14, acc: 0.7, p: "bullet", gnd: 1, sfx: "autocannon" },
    tow: { name: "TOW-2B", r: 900, rl: 15, hard: 46, soft: 8, acc: 0.8, p: "atgm", am: 4, gnd: 1, sfx: "atgm" },
    javelin: { name: "Javelin", r: 600, rl: 14, hard: 46, soft: 8, acc: 0.85, p: "atgm", am: 2, gnd: 1, sfx: "atgm" },
    m230: { name: "30 mm chain gun", r: 600, rl: 2, hard: 6, soft: 15, acc: 0.6, p: "bullet", am: 30, gnd: 1, sfx: "chaingun", popup: 1 },
    hellfire: { name: "AGM-179 JAGM", r: 1000, rl: 4, hard: 55, soft: 12, acc: 0.85, p: "atgm", am: 8, gnd: 1, sfx: "heliatgm", popup: 1 },
    msh30: { name: "30 mm XM914 cannon", r: 650, rl: 1.6, air: 18, hard: 5, soft: 12, acc: 0.65, p: "bullet", gnd: 1, air1: 1, sfx: "autocannon" },
    amraam: { name: "AMRAAM-ER", r: 1800, rl: 5, air: 80, acc: 0.7, p: "sam", am: 6, air1: 1, sfx: "sam" },
    gun125cn: { name: "125 mm gun", r: 680, rl: 6.5, hard: 44, soft: 22, acc: 0.75, p: "shell", gnd: 1, sfx: "tankgun" },
    gl125: { name: "Gun-launched ATGM", r: 950, minr: 450, rl: 16, hard: 42, soft: 8, acc: 0.7, p: "atgm", am: 4, gnd: 1, sfx: "atgm" },
    zbd100: { name: "100 mm / 30 mm", r: 550, rl: 3, hard: 9, soft: 16, acc: 0.65, p: "bullet", gnd: 1, sfx: "autocannon" },
    gl100: { name: "100 mm gun-launched ATGM", r: 850, rl: 15, hard: 38, soft: 8, acc: 0.72, p: "atgm", am: 4, gnd: 1, sfx: "atgm" },
    hj73: { name: "HJ-73D", r: 750, rl: 15, hard: 36, soft: 8, acc: 0.7, p: "atgm", am: 4, gnd: 1, sfx: "atgm" },
    pf98: { name: "PF-98", r: 300, rl: 10, hard: 32, soft: 9, acc: 0.6, p: "atgm", am: 3, gnd: 1, sfx: "atgm" },
    hj12: { name: "HJ-12", r: 600, rl: 14, hard: 44, soft: 8, acc: 0.82, p: "atgm", am: 2, gnd: 1, sfx: "atgm" },
    fn16: { name: "FN-16 MANPADS", r: 550, rl: 8, air: 60, acc: 0.6, p: "manpads", am: 2, air1: 1, sfx: "manpads" },
    phl16r: { name: "PHL-16 guided rockets", r: 4500, minr: 600, rl: 26, hard: 30, soft: 38, acc: 1, p: "arty", am: 10, salvo: 3, scatter: 0.4, gnd: 1, ind: 1, aoe: 32, sfx: "mlrs" },
    pgl25: { name: "25 mm twin cannon", r: 650, rl: 1.5, air: 18, hard: 3, soft: 10, acc: 0.65, p: "bullet", gnd: 1, air1: 1, sfx: "revolver" },
    pglMsl: { name: "FN-16 launcher", r: 900, rl: 5, air: 60, acc: 0.65, p: "sam", am: 4, air1: 1, sfx: "sam" },
    hq17: { name: "HQ-17A missile", r: 1300, rl: 4, air: 75, acc: 0.7, p: "sam", am: 8, air1: 1, sfx: "sam" },
    akd10: { name: "AKD-10", r: 950, rl: 4, hard: 50, soft: 12, acc: 0.8, p: "atgm", am: 8, gnd: 1, sfx: "heliatgm", popup: 1 },
    gun23: { name: "23 mm cannon", r: 550, rl: 2.2, hard: 5, soft: 14, acc: 0.6, p: "bullet", am: 30, gnd: 1, sfx: "chaingun", popup: 1 },
  };
  // all ranges and sights in the tables are scaled by this factor when the game loads (v0.3: half of the table values)
  AS.RANGE = 0.5;
  for (const k in W) { W[k].r = Math.round(W[k].r * AS.RANGE); if (W[k].minr) W[k].minr = Math.round(W[k].minr * AS.RANGE); }
  AS.WEAPONS = W;

  const T = (AS.TYPES = {
    /* ---------------- Germany ---------------- */
    leo2a8: { nat: "DE", name: "Leopard 2A8", cls: "Main battle tank", icon: "tank", mob: "track", speed: 9, hp: 100, armor: 0.55, sight: 550, len: 7.7, wid: 3.8, turret: 1, weapons: ["gun120"], cost: 300 },
    puma: { nat: "DE", name: "Puma S1", cls: "Infantry fighting vehicle", icon: "ifv", mob: "track", speed: 9, hp: 70, armor: 0.75, sight: 550, len: 7.6, wid: 3.9, turret: 1, weapons: ["ac30", "spikeLR"], cost: 220 },
    pzgren: { nat: "DE", name: "Panzergrenadiere", cls: "Mechanized infantry squad", icon: "inf", mob: "foot", speed: 2.4, men: 8, sight: 400, weapons: ["rifle", "pzf3"], cost: 120, dig: 1, airmob: 1 },
    fsj: { nat: "DE", name: "Fallschirmjäger", cls: "Airborne infantry squad", icon: "inf", mob: "foot", speed: 2.6, men: 8, sight: 420, weapons: ["rifle", "mells", "stingerTeam"], cost: 160, dig: 1, airmob: 1, para: 1 },
    fennek: { nat: "DE", name: "Fennek", cls: "Reconnaissance vehicle", icon: "recon", mob: "wheel", speed: 13, hp: 40, armor: 0.95, sight: 1000, len: 5.7, wid: 2.5, weapons: ["hmg"], cost: 130, recon: 1 },
    pzh2000: { nat: "DE", name: "PzH 2000", cls: "Self-propelled howitzer", icon: "arty", mob: "track", speed: 8, hp: 60, armor: 0.9, sight: 300, len: 7.9, wid: 3.6, turret: 1, weapons: ["how155"], cost: 260 },
    mars2: { nat: "DE", name: "MARS II", cls: "Rocket artillery (GMLRS)", icon: "mlrs", mob: "track", speed: 8, hp: 55, armor: 0.95, sight: 300, len: 7.0, wid: 3.0, turret: 1, weapons: ["gmlrs"], cost: 320 },
    skyranger: { nat: "DE", name: "Skyranger 30", cls: "Short-range air defence", icon: "spaag", mob: "wheel", speed: 11, hp: 50, armor: 0.9, sight: 500, airSight: 1600, len: 7.9, wid: 3.0, turret: 1, weapons: ["sky30"], cost: 220 },
    tiger: { nat: "DE", name: "Tiger UHT", cls: "Attack helicopter", icon: "heli", mob: "air", heli: 1, speed: 46, hp: 50, armor: 0.9, sight: 750, len: 14, wid: 4.5, rotor: 13, fuel: 240, weapons: ["pars", "stinger"], cost: 360 },
    lkh: { nat: "DE", name: "H145M LKH", cls: "Light attack helicopter – 8 × Spike ER2", icon: "lkh", mob: "air", heli: 1, speed: 48, hp: 36, armor: 1, sight: 750, len: 13, wid: 3, rotor: 11, fuel: 230, weapons: ["spikeER2"], cost: 300 },
    nh90: { nat: "DE", name: "NH90 TTH", cls: "Transport helicopter (1 squad)", icon: "trans", mob: "air", heli: 1, speed: 50, hp: 40, armor: 1, sight: 600, len: 16, wid: 3.6, rotor: 16, fuel: 260, cap: 1, weapons: ["door"], cost: 280 },
    farpDE: { nat: "DE", name: "FARP", cls: "Forward arming and refuelling point", icon: "farp", mob: "wheel", speed: 10, hp: 60, armor: 0, sight: 300, len: 10, wid: 2.6, farp: 1, cost: 150 },
    a400m: { nat: "DE", name: "A400M", cls: "Transport aircraft", icon: "plane", mob: "air", plane: 1, speed: 120, hp: 200, armor: 1, sight: 0, len: 45, wid: 42 },
    lrauv: { nat: "*", name: "Attack UAV", cls: "Long range attack UAV", icon: "drone", mob: "air", drone: 1, speed: 55, hp: 8, armor: 1, sight: 0, len: 3, wid: 2.5 },
    luna: { nat: "DE", name: "LUNA NG", cls: "Reconnaissance UAV", icon: "uav", mob: "air", uav: 1, speed: 30, hp: 15, armor: 1, sight: 650, len: 4, wid: 4.2, fuel: 75 },
    /* ---------------- Russia ---------------- */
    t90m: { nat: "RU", name: "T-90M", cls: "Main battle tank", icon: "tank", mob: "track", speed: 8.5, hp: 95, armor: 0.6, sight: 500, len: 7.0, wid: 3.8, turret: 1, weapons: ["gun125", "refleks"], cost: 280 },
    t80bvm: { nat: "RU", name: "T-80BVM", cls: "Main battle tank", icon: "tank", mob: "track", speed: 10, hp: 85, armor: 0.65, sight: 480, len: 7.0, wid: 3.6, turret: 1, weapons: ["gun125", "refleks"], cost: 250 },
    bmp3: { nat: "RU", name: "BMP-3", cls: "Infantry fighting vehicle (amphibious)", icon: "ifv", mob: "track", speed: 9, hp: 60, armor: 0.85, sight: 500, len: 7.1, wid: 3.3, turret: 1, swim: 1, weapons: ["bmp100", "arkan"], cost: 200 },
    msr: { nat: "RU", name: "Motor rifles", cls: "Motor rifle squad", icon: "inf", mob: "foot", speed: 2.3, men: 8, sight: 380, weapons: ["rifle", "rpg"], cost: 110, dig: 1 },
    verbaTeam: { nat: "RU", name: "Verba team", cls: "MANPADS team", icon: "inf", mob: "foot", speed: 2.3, men: 3, sight: 380, airSight: 1200, weapons: ["rifle", "verba"], cost: 120, dig: 1 },
    msta: { nat: "RU", name: "2S19M2 Msta-S", cls: "Self-propelled howitzer", icon: "arty", mob: "track", speed: 7.5, hp: 60, armor: 0.9, sight: 300, len: 7.2, wid: 3.4, turret: 1, weapons: ["how152"], cost: 240 },
    pantsir: { nat: "RU", name: "Pantsir-S1", cls: "Short-range air defence", icon: "sam", mob: "wheel", speed: 10, hp: 50, armor: 0.95, sight: 500, airSight: 2000, len: 9, wid: 3, turret: 1, weapons: ["pantsirMsl", "pantsirGun"], cost: 300 },
    torm2: { nat: "RU", name: "Tor-M2", cls: "Medium-range air defence", icon: "sam", mob: "track", speed: 8.5, hp: 50, armor: 0.95, sight: 500, airSight: 2200, len: 7.5, wid: 3.3, turret: 1, weapons: ["tor"], cost: 320 },
    ka52: { nat: "RU", name: "Ka-52M", cls: "Attack helicopter", icon: "ka52", mob: "air", heli: 1, speed: 45, hp: 55, armor: 0.9, sight: 750, len: 14, wid: 4.6, rotor: 14.5, coax: 1, fuel: 240, weapons: ["vikhr", "ka30"], cost: 360 },
    farpRU: { nat: "RU", name: "FARP", cls: "Forward arming and refuelling point", icon: "farp", mob: "wheel", speed: 10, hp: 60, armor: 0, sight: 300, len: 10, wid: 2.6, farp: 1, cost: 150 },
    btr82a: { nat: "RU", name: "BTR-82A", cls: "Armoured personnel carrier (amphibious)", icon: "ifv", mob: "wheel", speed: 12, hp: 45, armor: 0.9, sight: 480, len: 7.7, wid: 2.9, turret: 1, swim: 1, weapons: ["ac30"], cost: 150 },
    vdv: { nat: "RU", name: "VDV paratroopers", cls: "Airborne infantry squad", icon: "inf", mob: "foot", speed: 2.6, men: 8, sight: 400, weapons: ["rifle", "rpg", "verba"], cost: 150, dig: 1, airmob: 1, para: 1 },
    tigr: { nat: "RU", name: "Tigr-M", cls: "Reconnaissance vehicle", icon: "recon", mob: "wheel", speed: 14, hp: 38, armor: 0.95, sight: 950, len: 5.7, wid: 2.4, weapons: ["hmg"], cost: 120, recon: 1 },
    tornados: { nat: "RU", name: "Tornado-S", cls: "Long-range rocket artillery", icon: "mlrs", mob: "wheel", speed: 11, hp: 45, armor: 1, sight: 300, len: 12, wid: 3.1, weapons: ["tornado"], cost: 340 },
    mi8: { nat: "RU", name: "Mi-8AMTSh", cls: "Transport helicopter (1 squad)", icon: "trans", mob: "air", heli: 1, speed: 48, hp: 45, armor: 0.95, sight: 600, len: 18, wid: 3.4, rotor: 21, fuel: 280, cap: 1, weapons: ["door"], cost: 260 },
    orlan: { nat: "RU", name: "Orlan-10", cls: "Reconnaissance UAV", icon: "uav", mob: "air", uav: 1, speed: 30, hp: 15, armor: 1, sight: 650, len: 3, wid: 3.1, fuel: 75 },
    il76: { nat: "RU", name: "Il-76MD", cls: "Transport aircraft", icon: "plane", mob: "air", plane: 1, speed: 120, hp: 220, armor: 1, sight: 0, len: 47, wid: 50 },
    /* ---------------- USA (campaign to come) ---------------- */
    m1e3: { nat: "US", name: "M1E3 Abrams", cls: "Main battle tank", icon: "tank", mob: "track", speed: 9.5, hp: 100, armor: 0.55, sight: 580, len: 8.0, wid: 3.7, turret: 1, weapons: ["gun120"], cost: 320 },
    m1a2: { nat: "US", name: "M1A2 SEPv3", cls: "Main battle tank", icon: "tank", mob: "track", speed: 8.5, hp: 105, armor: 0.55, sight: 550, len: 8.0, wid: 3.7, turret: 1, weapons: ["gun120"], cost: 300 },
    m2a4: { nat: "US", name: "M2A4 Bradley", cls: "Infantry fighting vehicle", icon: "ifv", mob: "track", speed: 8.5, hp: 65, armor: 0.8, sight: 550, len: 6.6, wid: 3.6, turret: 1, weapons: ["ac25", "tow"], cost: 210 },
    stryker: { nat: "US", name: "Stryker Dragoon", cls: "Wheeled infantry carrier", icon: "ifv", mob: "wheel", speed: 13, hp: 50, armor: 0.9, sight: 500, len: 7.0, wid: 2.7, turret: 1, weapons: ["ac30"], cost: 170 },
    usinf: { nat: "US", name: "Infantry squad", cls: "Mechanized infantry squad", icon: "inf", mob: "foot", speed: 2.4, men: 9, sight: 400, weapons: ["rifle", "javelin"], cost: 125, dig: 1, airmob: 1 },
    usab: { nat: "US", name: "82nd Airborne", cls: "Airborne infantry squad", icon: "inf", mob: "foot", speed: 2.6, men: 9, sight: 420, weapons: ["rifle", "javelin", "stingerTeam"], cost: 165, dig: 1, airmob: 1, para: 1 },
    jltv: { nat: "US", name: "JLTV", cls: "Reconnaissance vehicle", icon: "recon", mob: "wheel", speed: 14, hp: 40, armor: 0.95, sight: 950, len: 6.2, wid: 2.5, weapons: ["hmg"], cost: 125, recon: 1 },
    m109a7: { nat: "US", name: "M109A7 Paladin", cls: "Self-propelled howitzer", icon: "arty", mob: "track", speed: 7.5, hp: 60, armor: 0.9, sight: 300, len: 9.7, wid: 3.9, turret: 1, weapons: ["how155"], cost: 250 },
    himars: { nat: "US", name: "M142 HIMARS", cls: "Rocket artillery (GMLRS)", icon: "mlrs", mob: "wheel", speed: 12, hp: 45, armor: 1, sight: 300, len: 7.0, wid: 2.4, weapons: ["gmlrs"], cost: 320 },
    mshorad: { nat: "US", name: "M-SHORAD", cls: "Short-range air defence", icon: "spaag", mob: "wheel", speed: 12, hp: 50, armor: 0.9, sight: 500, airSight: 1600, len: 7.0, wid: 2.7, turret: 1, weapons: ["msh30", "stinger"], cost: 240 },
    nasams: { nat: "US", name: "NASAMS", cls: "Medium-range air defence", icon: "sam", mob: "wheel", speed: 10, hp: 40, armor: 1, sight: 400, airSight: 2400, len: 9, wid: 2.5, weapons: ["amraam"], cost: 330 },
    ah64e: { nat: "US", name: "AH-64E Apache", cls: "Attack helicopter", icon: "heli", mob: "air", heli: 1, speed: 47, hp: 55, armor: 0.9, sight: 780, len: 17.7, wid: 5, rotor: 14.6, fuel: 240, weapons: ["hellfire", "m230"], cost: 380 },
    uh60m: { nat: "US", name: "UH-60M Black Hawk", cls: "Transport helicopter (1 squad)", icon: "trans", mob: "air", heli: 1, speed: 52, hp: 40, armor: 1, sight: 600, len: 19.8, wid: 3, rotor: 16.4, fuel: 260, cap: 1, weapons: ["door"], cost: 270 },
    mq1c: { nat: "US", name: "MQ-1C Gray Eagle", cls: "Reconnaissance UAV", icon: "uav", mob: "air", uav: 1, speed: 35, hp: 18, armor: 1, sight: 750, len: 8, wid: 17, fuel: 120 },
    c17: { nat: "US", name: "C-17 Globemaster III", cls: "Transport aircraft", icon: "plane", mob: "air", plane: 1, speed: 125, hp: 220, armor: 1, sight: 0, len: 53, wid: 52 },
    farpUS: { nat: "US", name: "FARP", cls: "Forward arming and refuelling point", icon: "farp", mob: "wheel", speed: 10, hp: 60, armor: 0, sight: 300, len: 10, wid: 2.6, farp: 1, cost: 150 },
    /* ---------------- China (campaign to come) ---------------- */
    ztz100: { nat: "CN", name: "ZTZ-100", cls: "Main battle tank", icon: "tank", mob: "track", speed: 9.5, hp: 95, armor: 0.58, sight: 580, len: 7.5, wid: 3.6, turret: 1, weapons: ["gun125cn"], cost: 310 },
    ztz99a: { nat: "CN", name: "ZTZ-99A", cls: "Main battle tank", icon: "tank", mob: "track", speed: 9, hp: 100, armor: 0.58, sight: 540, len: 7.6, wid: 3.5, turret: 1, weapons: ["gun125cn", "gl125"], cost: 290 },
    zbd04a: { nat: "CN", name: "ZBD-04A", cls: "Infantry fighting vehicle (amphibious)", icon: "ifv", mob: "track", speed: 9, hp: 60, armor: 0.82, sight: 520, len: 7.4, wid: 3.3, turret: 1, swim: 1, weapons: ["zbd100", "gl100"], cost: 200 },
    zbl08: { nat: "CN", name: "ZBL-08", cls: "Wheeled infantry fighting vehicle (amphibious)", icon: "ifv", mob: "wheel", speed: 13, hp: 50, armor: 0.88, sight: 500, len: 8.0, wid: 3.0, turret: 1, swim: 1, weapons: ["ac30", "hj73"], cost: 190 },
    plainf: { nat: "CN", name: "PLA infantry", cls: "Mechanized infantry squad", icon: "inf", mob: "foot", speed: 2.4, men: 8, sight: 390, weapons: ["rifle", "pf98"], cost: 110, dig: 1, airmob: 1 },
    plaab: { nat: "CN", name: "PLA airborne", cls: "Airborne infantry squad", icon: "inf", mob: "foot", speed: 2.6, men: 8, sight: 410, weapons: ["rifle", "hj12", "fn16"], cost: 155, dig: 1, airmob: 1, para: 1 },
    csk: { nat: "CN", name: "CSK-181", cls: "Reconnaissance vehicle", icon: "recon", mob: "wheel", speed: 14, hp: 38, armor: 0.95, sight: 950, len: 5.2, wid: 2.3, weapons: ["hmg"], cost: 120, recon: 1 },
    pcl181: { nat: "CN", name: "PCL-181", cls: "Truck-mounted howitzer", icon: "arty", mob: "wheel", speed: 12, hp: 45, armor: 1, sight: 300, len: 10, wid: 2.6, weapons: ["how155"], cost: 230 },
    phl16: { nat: "CN", name: "PHL-16", cls: "Rocket artillery", icon: "mlrs", mob: "wheel", speed: 11, hp: 45, armor: 1, sight: 300, len: 11.5, wid: 3.0, weapons: ["phl16r"], cost: 330 },
    pgl625: { nat: "CN", name: "PGL-625", cls: "Short-range air defence", icon: "spaag", mob: "wheel", speed: 12, hp: 45, armor: 0.95, sight: 500, airSight: 1600, len: 8.0, wid: 2.7, turret: 1, weapons: ["pgl25", "pglMsl"], cost: 240 },
    hq17a: { nat: "CN", name: "HQ-17A", cls: "Medium-range air defence", icon: "sam", mob: "wheel", speed: 11, hp: 45, armor: 0.95, sight: 500, airSight: 2200, len: 9.5, wid: 3.0, turret: 1, weapons: ["hq17"], cost: 320 },
    z10: { nat: "CN", name: "Z-10ME", cls: "Attack helicopter", icon: "heli", mob: "air", heli: 1, speed: 46, hp: 50, armor: 0.9, sight: 750, len: 14.2, wid: 4.3, rotor: 13, fuel: 240, weapons: ["akd10", "gun23"], cost: 350 },
    z20: { nat: "CN", name: "Z-20", cls: "Transport helicopter (1 squad)", icon: "trans", mob: "air", heli: 1, speed: 51, hp: 40, armor: 1, sight: 600, len: 19.8, wid: 3, rotor: 16.4, fuel: 260, cap: 1, weapons: ["door"], cost: 270 },
    ch4: { nat: "CN", name: "CH-4", cls: "Reconnaissance UAV", icon: "uav", mob: "air", uav: 1, speed: 35, hp: 18, armor: 1, sight: 750, len: 8.5, wid: 18, fuel: 120 },
    y20: { nat: "CN", name: "Y-20", cls: "Transport aircraft", icon: "plane", mob: "air", plane: 1, speed: 125, hp: 220, armor: 1, sight: 0, len: 47, wid: 50 },
    farpCN: { nat: "CN", name: "FARP", cls: "Forward arming and refuelling point", icon: "farp", mob: "wheel", speed: 10, hp: 60, armor: 0, sight: 300, len: 10, wid: 2.6, farp: 1, cost: 150 },
  });
  for (const id in T) {
    const t = T[id];
    t.id = id;
    if (t.men) t.hp = t.men * 10;
    if (t.sight) t.sight = Math.round(t.sight * AS.RANGE);
    if (t.airSight) t.airSight = Math.round(t.airSight * AS.RANGE);
    t.weapons = (t.weapons || []).map((w) => Object.assign({ id: w }, W[w]));
    t.air = t.mob === "air";
    t.armored = !!t.armor && t.armor < 1 && !t.air;
    t.aa = t.weapons.some((w) => w.air1 && !w.gnd) || t.icon === "spaag" || t.icon === "sam";
  }

  // the four armies; the campaigns follow Aviation General (eight battles each)
  AS.ARMIES = {
    DE: { name: "Bundeswehr", adj: "German", color: "#3d8bff", enemy: "RU" },
    RU: { name: "Russian Ground Forces", adj: "Russian", color: "#e5483a", enemy: "DE" },
    US: { name: "US Army", adj: "American", color: "#3d8bff", enemy: "CN" },
    CN: { name: "People's Liberation Army", adj: "Chinese", color: "#e5483a", enemy: "US" },
  };
  AS.CAMPAIGNS = {
    DE: [["Border Watch", "defend"], ["The Mill Valley", "attack"], ["Hold the Ridge", "defend"], ["Forest Road", "attack"], ["Twin Bridges", "attack"], ["Counterstroke", "defend"], ["The Long River", "attack"], ["Gates of the Capital", "attack"]],
    RU: [["Recon in Force", "attack"], ["Marsh Road", "attack"], ["The Bend", "defend"], ["Hill Country", "attack"], ["Night Bridge", "attack"], ["Rearguard", "defend"], ["Breakthrough", "attack"], ["Last Line", "attack"]],
    US: [["Beachhead Valley", "attack"], ["Route Iron", "attack"], ["Hold the Pass", "defend"], ["River of Hills", "attack"], ["Air Cavalry", "attack"], ["Firebase", "defend"], ["Highland Push", "attack"], ["The Citadel", "attack"]],
    CN: [["First Contact", "attack"], ["Terraced Hills", "attack"], ["Hold the Crossing", "defend"], ["Valley Thrust", "attack"], ["Lightning Bridges", "attack"], ["The Dam Road", "defend"], ["Mountain Gate", "attack"], ["Decisive Battle", "attack"]],
  };

  // real ranges of the weapons (public figures, rounded) – the game uses shortened ones
  AS.REAL = {
    gun120: "about 4 km", gun125: "about 3 km", refleks: "5 km", ac30: "about 3 km", spikeLR: "4 km", bmp100: "100 mm 4 km, 30 mm 2 km",
    arkan: "5.5 km", hmg: "1.5 km", rifle: "rifles 300–500 m, MG 1 km", pzf3: "600 m", mells: "4 km", rpg: "500 m", verba: "6.4 km",
    stingerTeam: "about 5 km", how155: "30 km (40 km with base bleed)", gmlrs: "15–84 km", how152: "25 km (29 km rocket-assisted)",
    sky30: "3 km", pantsirGun: "4 km", pantsirMsl: "20 km", tor: "15 km", pars: "7 km", stinger: "about 5 km", spikeER2: "16 km (air-launched)",
    vikhr: "10 km", ka30: "up to 4 km", door: "1 km", tornado: "20–120 km", ac25: "2.5 km", tow: "3.75 km", javelin: "4 km",
    m230: "1.5 km", hellfire: "8 km", msh30: "3 km", amraam: "about 40 km", gun125cn: "about 3 km", gl125: "5 km",
    zbd100: "100 mm 4 km, 30 mm 2 km", gl100: "5.5 km", hj73: "3 km", pf98: "800 m", hj12: "4 km", fn16: "6 km",
    phl16r: "up to 130 km (300 mm rockets)", pgl25: "about 3 km", pglMsl: "6 km", hq17: "15 km", akd10: "8 km", gun23: "2 km",
  };
  // where the same weapon differs between systems
  AS.REAL_T = {
    btr82a: { ac30: "2 km" }, zbl08: { ac30: "2 km" }, m109a7: { how155: "24 km (30 km rocket-assisted)" }, pcl181: { how155: "40 km" },
    himars: { gmlrs: "15–84 km" },
  };
  // real top speeds (road, km/h, rounded) – the game moves its units more slowly
  AS.SPEED = {
    leo2a8: 70, puma: 70, fennek: 115, pzh2000: 60, mars2: 50, skyranger: 100, tiger: 290, lkh: 250, nh90: 300, a400m: 780, luna: 70, lrauv: 185,
    t90m: 60, t80bvm: 70, bmp3: 70, msta: 60, pantsir: 90, torm2: 65, ka52: 300, btr82a: 100, tigr: 140, tornados: 60, mi8: 250, orlan: 150, il76: 850,
    m1e3: 70, m1a2: 67, m2a4: 61, stryker: 100, jltv: 110, m109a7: 61, himars: 85, mshorad: 100, nasams: 90, ah64e: 280, uh60m: 280, mq1c: 280, c17: 830,
    ztz100: 70, ztz99a: 70, zbd04a: 65, zbl08: 100, csk: 120, pcl181: 90, phl16: 60, pgl625: 90, hq17a: 80, z10: 270, z20: 280, ch4: 235, y20: 800,
    farpDE: 90, farpRU: 90, farpUS: 90, farpCN: 90,
  };
  // the real range of a weapon of a system, as text ("about 4 km")
  AS.realRange = (typeId, w) => (AS.REAL_T[typeId] && AS.REAL_T[typeId][w.id]) || AS.REAL[w.id] || "";

  // the specials of each army: transport aircraft and paratroopers, reconnaissance UAV (the attack UAVs are the same)
  AS.SPECIALS = {
    DE: { plane: "a400m", troops: "fsj", recon: "luna" },
    RU: { plane: "il76", troops: "vdv", recon: "orlan" },
    US: { plane: "c17", troops: "usab", recon: "mq1c" },
    CN: { plane: "y20", troops: "plaab", recon: "ch4" },
  };

  // air defence sees helicopters in low-level flight late (ground clutter): shorter reach against them
  AS.LOWLEVEL = 25;      // below this height (m) a helicopter counts as low-level
  AS.LOWLEVEL_F = 0.65;  // share of the air defence reach against low-level helicopters
  // counter-battery radar: a firing gun or rocket launcher is located for this many seconds
  AS.CB_TIME = 15;

  // experience: points needed for 1, 2 and 3 stars, and what a star is worth
  AS.XP = [6, 16, 32];
  AS.xpLevel = (xp) => (xp >= AS.XP[2] ? 3 : xp >= AS.XP[1] ? 2 : xp >= AS.XP[0] ? 1 : 0);
})(window.AS);
