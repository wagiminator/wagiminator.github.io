/* Aviation Strike: the database – every system of the four armies with its picture, what it is, its values in
   this game and how to play it. Taken over from Aviation General (texts and pictures: assets/units/*.webp, the
   helicopters with their rotor: assets/db/*.webp). The ranges and top speeds are the real ones, the other values those
   of the real-time game. Systems that are not in a battle yet are marked "later". */
"use strict";

(function (AS) {
  const { U, D, Input: I } = AS;
  const A = AS.Audio, TY = AS.TYPES, WP = AS.WEAPONS;
  const States = (AS.States = AS.States || {});
  const inR = (b) => I.m.x >= b.x && I.m.x <= b.x + b.w && I.m.y >= b.y && I.m.y <= b.y + b.h;

  // what the real system is (short and general – the game values are abstractions)
  const DESC = {
    leo2a8: "The newest Leopard 2 version with a 120 mm gun and an active protection system – Germany's main battle tank of the 2030s.",
    puma: "Tracked infantry fighting vehicle with a 30 mm cannon and Spike LR anti-tank missiles; it carries a squad of Panzergrenadiere.",
    pzgren: "Mechanised infantry that fights dismounted next to its Puma vehicles, with rifles, machine guns and Panzerfaust 3.",
    fsj: "Germany's airborne infantry, trained for parachute jumps and helicopter assaults, with MELLS anti-tank missiles and Stinger.",
    fennek: "Light four-wheeled scout car with a sensor mast – small, quiet and hard to spot.",
    pzh2000: "155 mm self-propelled howitzer, one of the fastest-firing artillery systems in service.",
    mars2: "Tracked multiple rocket launcher that fires GMLRS guided rockets far behind the enemy line.",
    skyranger: "Revolver-cannon air defence on a Boxer, built against drones and helicopters at short range.",
    tiger: "Franco-German attack helicopter with a mast-mounted sight, PARS 3 LR anti-tank missiles and Stinger air-to-air missiles. It is to be retired around 2032.",
    lkh: "Light combat helicopter based on the H145M with a five-blade rotor, carrying up to eight Spike ER2 missiles that can be guided onto targets beyond its own line of sight.",
    nh90: "Medium transport helicopter that moves infantry over rivers and past the enemy line.",
    farpDE: "Forward arming and refuelling point: fuel and ammunition trucks and four landing pads for the helicopters close to the front.",
    a400m: "Four-engined military transport aircraft; in the game it drops a squad of Fallschirmjäger.",
    luna: "Small reconnaissance drone that watches the battlefield from above.",
    lrauv: "One-way attack drones launched from far behind the front. Every army in the game has a flight of ten of them.",
    t90m: "Russia's main battle tank with a 125 mm gun, Relikt reactive armour and improved fire control.",
    t80bvm: "Modernised gas-turbine tank – fast, but less well protected than the T-90M.",
    bmp3: "Amphibious infantry fighting vehicle with a 100 mm gun-launcher and a 30 mm cannon.",
    msr: "Motor rifle infantry with rifles, machine guns and RPG-29 anti-tank rocket launchers.",
    verbaTeam: "A small team with Verba shoulder-launched air defence missiles that travels with the motor rifles.",
    msta: "152 mm self-propelled howitzer, the backbone of Russian tube artillery.",
    pantsir: "Gun and missile air defence on a truck, against drones, helicopters and missiles.",
    torm2: "Tracked short- to medium-range missile air defence system.",
    ka52: "Two-seat attack helicopter with coaxial rotors, Vikhr anti-tank missiles and a 30 mm cannon.",
    farpRU: "Forward arming and refuelling point of the Russian army aviation.",
    btr82a: "Eight-wheeled amphibious armoured personnel carrier with a 30 mm cannon.",
    vdv: "Russian airborne troops, with RPG-29 and Verba air defence missiles.",
    tigr: "Armoured four-wheel-drive vehicle used by reconnaissance units.",
    tornados: "300 mm long-range rocket artillery on a wheeled truck.",
    mi8: "Robust transport helicopter of the Mi-8 family.",
    orlan: "Small reconnaissance drone, widely used to find targets for the artillery.",
    il76: "Four-engined transport aircraft of the Russian airborne troops.",
    m1e3: "The next Abrams generation – lighter, better networked and with active protection.",
    m1a2: "The current Abrams version with a 120 mm gun and active protection.",
    m2a4: "Bradley infantry fighting vehicle with a 25 mm cannon and TOW anti-tank missiles.",
    stryker: "Eight-wheeled Stryker with a 30 mm cannon, the infantry carrier of the Stryker brigades.",
    usinf: "US infantry with Javelin fire-and-forget anti-tank missiles.",
    usab: "Paratroopers of the 82nd Airborne Division with Javelin and Stinger.",
    jltv: "Joint Light Tactical Vehicle in the reconnaissance role.",
    m109a7: "155 mm self-propelled howitzer.",
    himars: "Wheeled rocket launcher that fires precision-guided rockets at long range.",
    mshorad: "Stryker-based short-range air defence with a 30 mm cannon and Stinger missiles.",
    nasams: "Medium-range air defence that fires AMRAAM missiles from the ground.",
    ah64e: "The latest Apache, with JAGM/Hellfire missiles and a 30 mm chain gun.",
    uh60m: "Utility and transport helicopter.",
    mq1c: "Long-endurance reconnaissance drone.",
    c17: "Strategic transport aircraft that also drops paratroopers.",
    farpUS: "Forward arming and refuelling point of the US Army aviation.",
    ztz100: "China's newest tank with a low turret, active protection and networked sensors.",
    ztz99a: "Third-generation Chinese main battle tank with a 125 mm gun that also fires anti-tank missiles.",
    zbd04a: "Amphibious tracked infantry fighting vehicle with a 100 mm gun-launcher and a 30 mm cannon.",
    zbl08: "Eight-wheeled amphibious infantry fighting vehicle.",
    plainf: "Mechanised infantry with PF-98 anti-tank rocket launchers.",
    plaab: "Airborne infantry of the PLA, with HJ-12 anti-tank missiles and FN-16 air defence missiles.",
    csk: "Light armoured four-wheel-drive vehicle used for reconnaissance.",
    pcl181: "155 mm howitzer on a six-wheeled truck – quick to set up and to move.",
    phl16: "Long-range modular multiple rocket launcher.",
    pgl625: "Wheeled short-range air defence with 25 mm guns and missiles.",
    hq17a: "Wheeled short- to medium-range missile air defence.",
    z10: "Chinese attack helicopter with AKD-10 anti-tank missiles and a 23 mm cannon.",
    z20: "Medium utility helicopter of the Black Hawk class.",
    ch4: "Medium reconnaissance drone.",
    y20: "Strategic transport aircraft of the PLA Air Force.",
    farpCN: "Forward arming and refuelling point of the PLA army aviation.",
  };
  // systems of the Bundeswehr and the Russian army that are not in a battle yet
  // the systems that are in a battle already (tutorial and campaigns); the others come with later campaigns
  let USED = null;
  function used() {
    if (USED) return USED;
    USED = new Set(["lrauv"]);
    const C = AS.Campaign, addList = (l) => { if (l) for (const t of String(l).split(" ")) if (t) USED.add(t); };
    for (const side in AS.TUTORIAL.units) for (const u of AS.TUTORIAL.units[side]) USED.add(u[0]);
    for (const army in C.BATTLES) {
      const enemy = AS.ARMIES[army].enemy;
      C.START[army].forEach((t) => USED.add(t));
      Object.values(AS.SPECIALS[army]).forEach((t) => USED.add(t));
      USED.add("farp" + army); USED.add("farp" + enemy);
      for (const b of C.BATTLES[army]) {
        b.own.add.forEach((t) => USED.add(t));
        const f = b.foe;
        (f.def || []).forEach((d) => addList(d[1]));
        if (f.reserve) addList(f.reserve[2]);
        (f.waves || []).forEach((w) => addList(w[1]));
        (f.rear || []).forEach((r) => USED.add(r[2]));
        addList(f.helis);
      }
    }
    return USED;
  }
  const later = (t) => !used().has(t.id);
  // pictures from Aviation General (3/4 view); the FARPs share one
  const PIC = { farpDE: "farp", farpRU: "farp", farpUS: "farp", farpCN: "farp", verbaTeam: "msr" };
  // rotor masts in the pictures (picture pixels of 256), drawn by code as in Aviation General
  const ROTORS = {
    lkh: [{ x: 148, y: 94, r: 108, ry: 0.72, n: 5 }],
    tiger: [{ x: 148, y: 104, r: 104, ry: 0.68, n: 4, top: { x: 148, y: 80, r: 12, mast: 4 } }],
    nh90: [{ x: 152, y: 103, r: 100, ry: 0.66, n: 4 }],
    ka52: [{ x: 130, y: 112, r: 112, ry: 0.6, n: 3, dir: -1 }, { x: 131, y: 76, r: 112, ry: 0.6, n: 3 }],
    mi8: [{ x: 148, y: 100, r: 118, ry: 0.64, n: 5 }],
    ah64e: [{ x: 150, y: 118, r: 104, ry: 0.66, n: 4 }],
    uh60m: [{ x: 152, y: 126, r: 106, ry: 0.66, n: 4 }],
    z10: [{ x: 146, y: 111, r: 104, ry: 0.66, n: 5 }],
    z20: [{ x: 157, y: 119, r: 106, ry: 0.66, n: 5 }],
  };

  // how to play each class in this game
  const PLAY = {
    tank: "Your hardest hitter against armour and the best defence against it. Keep the front towards the enemy – the side armour lets through much more and the rear everything. Tracks are No Go in forests except along a road; in villages and forests let the infantry go first.",
    ifv: "The all-rounder next to the tanks: its cannon shreds infantry and light vehicles, its anti-tank missiles reach further than the tank guns. Hold it back a little and let it fire from cover.",
    apc: "Fast and lightly armoured. Screen the flanks, reach objectives early and finish off weakened units – keep it away from tanks and anti-tank weapons.",
    inf: "Infantry holds villages and forests, where it takes only about half the damage and is seen only from close by. Dig in (D) for more cover; moving loses it again. Helicopters can fly it (air assault).",
    para: "Elite infantry: it fights like infantry, digs in, and can be flown by transport helicopters.",
    recon: "Moves under cover: the enemy spots it only at half the usual distance unless it fires. Drive ahead to find targets for the artillery and the Spike ER2 – then pull back before the enemy finds you.",
    arty: "Indirect fire at whatever your units keep in sight, from its minimum range up to its reach. Every shot is located by counter-battery radar for 15 seconds – move after a mission, and stay well behind the front.",
    mlrs: "Heavy indirect fire with few rockets. Save it for the targets that matter: air defence, artillery, groups on objectives. After a salvo it is located by counter-battery radar – move it.",
    spaag: "Fires automatically at every helicopter and drone in reach – at helicopters in low-level flight only at about two thirds of its reach. Its cannon also hurts light vehicles and infantry. Keep it over your helicopters and the FARP.",
    sam: "Longer-range air defence that fires automatically at aircraft and drones; it has no weapon against ground targets. Protect it, and use it to close the sky over a whole sector.",
    heli: "Flies low behind cover (nap of the earth) and pops up to fire. It burns fuel all the time and carries few missiles: send it back to the FARP (R) to refuel and rearm. Check the air defence overlay (T) before you fly into enemy territory.",
    trans: "Board infantry by right-clicking the helicopter, then press U and click a landing zone: it lands, unloads with the rotors running and flies back to the FARP. Plan a route around air defence and land out of the enemy's direct fire.",
    uav: "Flies high, sees far over forests and hills and spots for the artillery and the Spike ER2. Fragile against air defence, and it can stay up only for a while (SPECIALS: Recon UAV).",
    plane: "Comes in at high altitude to drop paratroopers (SPECIALS: Paratroopers). Air defence on the flight path fires at it – choose a drop zone away from the enemy's air defence.",
    strike: "Under SPECIALS: the flight of ten drones attacks a spotted enemy anywhere on the map. Air defence on the way shoots some of them down; the more drones get through, the harder the hit. Then the next flight needs two minutes.",
    farp: "Four landing pads: helicopters that land there are refuelled, rearmed and repaired, four at a time. It can be packed up (30 s), driven as a column of trucks and set up again (45 s, on open firm ground); while packed up it serves no one. Hide it from enemy drones and keep air defence near it – helicopters on the ground are easy prey.",
  };
  const ORDER = ["tank", "ifv", "apc", "inf", "para", "recon", "arty", "mlrs", "spaag", "sam", "heli", "trans", "uav", "plane", "farp", "strike"];
  function group(t) {
    if (t.id === "lrauv") return "strike";
    if (t.farp) return "farp";
    if (t.plane) return "plane";
    if (t.heli) return t.cap ? "trans" : "heli";
    if (t.uav) return "uav";
    if (t.para) return "para";
    if (t.men) return "inf";
    if (t.icon === "ifv" && t.mob === "wheel" && !t.weapons.some((w) => w.p === "atgm")) return "apc";
    if (t.icon === "lkh" || t.icon === "ka52") return "heli";
    return ORDER.includes(t.icon) ? t.icon : "inf";
  }
  const MOBN = { track: "tracked", wheel: "wheeled", foot: "on foot", air: "air" };

  // special abilities, from the values
  function notes(t) {
    const N = [];
    if (t.weapons.some((w) => w.nlos)) N.push("Spike ER2 fires at any enemy that one of your units can see – no line of sight of its own needed.");
    if (t.swim) N.push("Amphibious: swims across the river without a bridge.");
    if (t.para) N.push("Can be dropped by parachute (SPECIALS: Paratroopers).");
    else if (t.airmob && !t.men) N.push("Can be flown by transport helicopters.");
    if (t.men && t.weapons.some((w) => w.p === "manpads")) N.push("Its MANPADS fire at helicopters and drones in reach by themselves.");
    if (t.weapons.some((w) => w.salvo)) N.push("Fires salvos of " + t.weapons.find((w) => w.salvo).salvo + " rockets.");
    if (t.heli && t.weapons.some((w) => w.air1 && !w.gnd)) N.push("Its Stinger missiles fire at enemy helicopters and drones.");
    if (later(t)) N.push("It comes into play with the " + AS.ARMIES[t.nat].adj + " campaign.");
    return N;
  }

  const REAL = AS.REAL, REAL_T = AS.REAL_T, SPEED = AS.SPEED;
  function weaponLine(t, w) {
    const dmg = [];
    if (w.hard) dmg.push("armour " + w.hard);
    if (w.soft) dmg.push("soft " + w.soft);
    if (w.air) dmg.push("air " + w.air);
    const real = AS.realRange(t.id, w);
    return w.name + ": " + real + (w.ind ? " (indirect)" : "") + "\n– in the game: every " + w.rl + " s" + (w.salvo ? " (" + w.salvo + " rockets)" : "") + " · " + dmg.join(", ") + (w.am != null ? " · " + w.am + " rounds" : "");
  }
  function stats(t) {
    const S = [];
    if (t.id === "lrauv") {
      S.push(["Flight", "10 drones, a new flight every 2 minutes"], ["Reach", "the whole map (any spotted enemy); real systems several hundred km"], ["Top speed", "about " + SPEED.lrauv + " km/h"]);
      return S;
    }
    S.push(["Top speed", t.mob === "foot" ? "on foot" : "about " + SPEED[t.id] + " km/h (" + MOBN[t.mob] + ")"]);
    let prot;
    if (t.men) prot = t.men + " men (" + t.hp + " hit points)";
    else if (t.armored) prot = t.hp + " hit points · front armour lets through " + Math.round(t.armor * 100) + " %, sides " + Math.round(Math.min(1, t.armor + 0.35) * 100) + " %, rear 115 %";
    else if (t.air) prot = t.hp + " hit points" + (t.armor < 1 ? " · armour takes " + Math.round((1 - t.armor) * 100) + " % off air defence hits" : "");
    else prot = t.hp + " hit points · unarmoured";
    S.push(["Protection", prot]);
    const ws = t.weapons.map((w) => weaponLine(t, w));
    S.push(["Weapons", ws.length ? ws.join("\n") : "none"]);
    if (t.cap) S.push(["Carries", "one infantry squad"]);
    if (t.cost) S.push(["Value", String(t.cost)]);
    return S;
  }

  const TABS = ["DE", "RU", "US", "CN", "*"];
  const tabName = (n) => (n === "*" ? "Specials" : AS.ARMIES[n].name);
  function listFor(nat) {
    const L = Object.keys(TY).filter((k) => TY[k].nat === nat && DESC[k]);
    return L.map((k, n) => ({ k, n })).sort((a, b) => ORDER.indexOf(group(TY[a.k])) - ORDER.indexOf(group(TY[b.k])) || a.n - b.n).map((o) => o.k);
  }

  // the pictures are loaded when they are first shown
  const pics = {};
  // the helicopters have pictures rendered with their main rotor (assets/db, from Aviation General);
  // if one is missing, the picture without rotor is shown and the rotor is drawn by code
  const DBPIC = new Set(["tiger", "lkh", "nh90", "ka52", "mi8", "ah64e", "uh60m", "z10", "z20"]);
  const load = (key, src, fail) => {
    if (!(key in pics)) { pics[key] = null; const im = new Image(); im.onload = () => { pics[key] = im; }; im.onerror = () => { pics[key] = false; if (fail) fail(); }; im.src = src; }
    return pics[key];
  };
  function pic(id) {
    if (DBPIC.has(id)) {
      const im = load("db:" + id, "assets/db/" + id + ".webp");
      if (im) return { im, rotor: true };
      if (im === null) return null;
    }
    const f = PIC[id] || id, im = load(f, "assets/units/" + f + ".webp");
    return im ? { im, rotor: false } : null;
  }
  function rotors(c, list, sc) {
    for (const ro of list) {
      const r = ro.r * sc;
      c.save(); c.translate((ro.x - 128) * sc, (ro.y - 128) * sc);
      for (let b = 0; b < ro.n; b++) {
        const a = 0.35 + (U.TAU / ro.n) * b, ex = Math.cos(a) * r, ey = Math.sin(a) * r * ro.ry;
        c.strokeStyle = "rgba(28,30,28,0.95)"; c.lineCap = "round"; c.lineWidth = Math.max(1.8, 9 * sc * (1 - 0.3 * Math.abs(Math.sin(a))));
        c.beginPath(); c.moveTo(0, 0); c.lineTo(ex, ey); c.stroke();
        c.fillStyle = "rgba(230,200,60,0.95)"; c.beginPath(); c.arc(ex, ey, Math.max(0.8, 2.2 * sc), 0, U.TAU); c.fill();
      }
      c.fillStyle = "#2a2d29"; c.beginPath(); c.ellipse(0, 0, 6 * sc, 4 * sc, 0, 0, U.TAU); c.fill();
      if (ro.top) { // the mast-mounted sight above the rotor
        const tx = (ro.top.x - ro.x) * sc, ty = (ro.top.y - ro.y) * sc;
        c.strokeStyle = "#3a4034"; c.lineWidth = ro.top.mast * sc; c.beginPath(); c.moveTo(0, 0); c.lineTo(tx, ty); c.stroke();
        c.fillStyle = "#4b5440"; c.beginPath(); c.arc(tx, ty, ro.top.r * sc, 0, U.TAU); c.fill();
        c.fillStyle = "rgba(20,30,40,0.9)"; c.beginPath(); c.arc(tx + ro.top.r * 0.35 * sc, ty, ro.top.r * 0.45 * sc, 0, U.TAU); c.fill();
      }
      c.restore();
    }
  }
  // text with line breaks ("\n") and word wrap; returns the y below it
  function para(c, s, x, y, w, size, color, lh = 1.28) {
    for (const part of s.split("\n")) y = D.wrap(c, part, x, y, w, size, color, lh);
    return y;
  }

  const LX = 40, LY = 118, LW = 270, ROW = 24;
  const rowsN = () => Math.floor((U.H - LY - 80) / ROW);
  States.database = {
    enter(arg) {
      this.back = (arg && arg.back) || "title";
      this.tab = Math.max(0, TABS.indexOf((arg && arg.nat) || "DE"));
      this.sel = 0; this.scroll = 0; this.dt = 0;
    },
    list() { return listFor(TABS[this.tab]); },
    leave() { if (this.back === "play") { AS.P.menu = true; AS.Main.setState("play", { resume: true }); } else AS.Main.setState("title"); },
    input() {
      const L = this.list(), W = U.W, H = U.H, rows = rowsN();
      if (I.key("Escape") || I.padHit(8) || I.padHit(1)) { this.leave(); return; }
      if (I.key("ArrowDown") || I.padHit(13)) this.pick(Math.min(L.length - 1, this.sel + 1));
      if (I.key("ArrowUp") || I.padHit(12)) this.pick(Math.max(0, this.sel - 1));
      if (I.key("ArrowRight") || I.padHit(15) || I.padHit(5)) this.setTab((this.tab + 1) % TABS.length);
      if (I.key("ArrowLeft") || I.padHit(14) || I.padHit(4)) this.setTab((this.tab + TABS.length - 1) % TABS.length);
      if (I.m.wheel && I.m.x < LX + LW) this.scroll = U.clamp(this.scroll + I.m.wheel, 0, Math.max(0, L.length - rows));
      const tw = Math.min(190, (W - 2 * LX - 4 * 10) / 5);
      this.buttons = TABS.map((n, k) => ({ label: tabName(n), x: LX + k * (tw + 10), y: 70, w: tw, h: 32, size: 15, active: k === this.tab, on: () => this.setTab(k) }));
      this.buttons.push({ label: this.back === "play" ? "Back to the battle" : "Back", x: W / 2 - 130, y: H - 58, w: 260, h: 40, on: () => this.leave() });
      if (I.m.lrelease) {
        for (const b of this.buttons) if (inR(b)) { A.sfx("click"); b.on(); return; }
        if (I.m.x >= LX && I.m.x <= LX + LW && I.m.y >= LY && I.m.y < LY + rows * ROW) {
          const k = this.scroll + Math.floor((I.m.y - LY) / ROW);
          if (k < L.length) { A.sfx("click"); this.sel = k; }
        }
      }
    },
    pick(k) {
      const rows = rowsN();
      this.sel = k;
      if (k < this.scroll) this.scroll = k;
      if (k >= this.scroll + rows) this.scroll = k - rows + 1;
    },
    setTab(k) { this.tab = k; this.sel = 0; this.scroll = 0; },
    update(dt) { this.dt = dt; },
    draw(c) {
      const W = U.W, H = U.H;
      c.fillStyle = "#11161a"; c.fillRect(0, 0, W, H);
      D.panel(c, 20, 14, W - 40, H - 86, 0.9);
      D.text(c, "DATABASE", LX, 44, 28, "#ffd36a", "left", 900, D.LOGO);
      D.text(c, "Every system: what it is, its real ranges and speed, its values in the game and how to play it", LX + 200, 46, 15, "#9aa6b0", "left", 600);
      for (const b of this.buttons || []) {
        if (b.active) { c.fillStyle = TABS[this.tab] === "*" ? "rgba(255,211,106,0.5)" : D.SIDE[TABS[this.tab]]; c.globalAlpha = 0.55; c.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); c.globalAlpha = 1; }
        D.button(c, b, inR(b));
      }
      // the list
      const L = this.list(), rows = rowsN();
      c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(LX, LY, LW, rows * ROW);
      let last = null;
      for (let r = 0; r < rows && this.scroll + r < L.length; r++) {
        const k = this.scroll + r, t = TY[L[k]], y = LY + r * ROW, g = group(t);
        if (k === this.sel) { c.fillStyle = "#3b4a5c"; c.fillRect(LX, y, LW, ROW); }
        else if (inR({ x: LX, y, w: LW, h: ROW })) { c.fillStyle = "#2a3542"; c.fillRect(LX, y, LW, ROW); }
        if (g !== last && r > 0) { c.fillStyle = "rgba(255,255,255,0.1)"; c.fillRect(LX + 6, y, LW - 12, 1); }
        last = g;
        const isLater = later(t);
        D.text(c, t.name, LX + 10, y + ROW / 2, 15, k === this.sel ? "#fff" : isLater ? "#aab4bd" : "#dfe6ec", "left", k === this.sel ? 700 : 600);
        if (isLater) D.text(c, "later", LX + LW - 10, y + ROW / 2, 12, "#7f8a94", "right", 600);
      }
      if (L.length > rows) {
        const h = rows * ROW, bh = Math.max(24, (h * rows) / L.length), by = LY + ((h - bh) * this.scroll) / (L.length - rows);
        c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(LX + LW - 4, by, 3, bh);
      }
      // the selected system
      const id = L[this.sel]; if (!id) return;
      const t = TY[id], X = LX + LW + 24, PIC = Math.min(250, Math.max(190, W - X - 560));
      c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(X, LY, PIC, PIC);
      c.strokeStyle = "#3e4c5a"; c.lineWidth = 1; c.strokeRect(X + 0.5, LY + 0.5, PIC - 1, PIC - 1);
      const img = pic(id);
      if (img) {
        const s = (PIC - 16) / 256;
        c.save(); c.translate(X + PIC / 2, LY + PIC / 2);
        c.shadowColor = "rgba(0,0,0,0.6)"; c.shadowBlur = 10; c.shadowOffsetX = 4; c.shadowOffsetY = 6;
        c.drawImage(img.im, -128 * s, -128 * s, 256 * s, 256 * s);
        c.shadowColor = "transparent";
        if (ROTORS[id] && !img.rotor) rotors(c, ROTORS[id], s);
        c.restore();
      } else D.text(c, "loading…", X + PIC / 2, LY + PIC / 2, 14, "#9aa6b0", "center", 600);
      const TX = X + PIC + 22, TW = W - 40 - TX;
      D.text(c, t.name, TX, LY + 12, 26, "#fff", "left", 900);
      let y = D.wrap(c, t.cls + (t.nat === "*" ? " · all armies" : " · " + AS.ARMIES[t.nat].name), TX, LY + 38, TW, 15, "#9fc6e8") + 4;
      const KW = 86;
      for (const [k, v] of stats(t)) {
        D.text(c, k, TX, y, 14, "#9aa6b0", "left", 600);
        y = para(c, v, TX + KW, y, TW - KW, 14, "#dfe6ec", 1.22) + 3;
      }
      // the texts under the picture, across the width
      let by = Math.max(LY + PIC + 20, y + 10);
      const BX = X, BW = W - 40 - BX;
      D.text(c, "What it is", BX, by, 16, "#ffd36a", "left", 800); by += 20;
      by = D.wrap(c, DESC[id], BX, by, BW, 14, "#dfe6ec", 1.28) + 8;
      D.text(c, "How to play it", BX, by, 16, "#ffd36a", "left", 800); by += 20;
      D.wrap(c, [PLAY[group(t)], ...notes(t)].filter(Boolean).join(" "), BX, by, BW, 14, "#dfe6ec", 1.28);
      D.text(c, "↑ ↓ choose · ← → army · Esc back", W - 40, H - 84, 13, "#7f8a94", "right", 600);
    },
  };
  AS.DB = { DESC, PLAY, group, listFor, notes, stats, TABS };
})(window.AS);
