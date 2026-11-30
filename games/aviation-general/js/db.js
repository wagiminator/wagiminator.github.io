/* Aviation General: the database – every system with its picture, what it is and how to play it */
"use strict";

(function (MG) {
  const { U, D, Input: I } = MG;
  const A = MG.Audio, TY = MG.TYPES;
  const W = U.W, H = U.H;
  const States = (MG.States = MG.States || {});
  const hit = (b) => I.mouse.x >= b.x && I.mouse.x <= b.x + b.w && I.mouse.y >= b.y && I.mouse.y <= b.y + b.h;

  // what the real system is (short, general – the game values are abstractions)
  const DESC = {
    leo2a8: "The newest Leopard 2 version with a 120 mm gun and an active protection system – Germany's main battle tank of the 2030s.",
    puma: "Tracked infantry fighting vehicle with a 30 mm cannon and Spike LR anti-tank missiles. Its Panzergrenadier squad rides inside and fights mounted or dismounted.",
    pzgren: "Light infantry of the Jägertruppe that fights on foot with rifles, machine guns and anti-tank weapons – at its best in forests, towns and broken ground.",
    fsj: "Germany's airborne infantry, trained for parachute jumps and helicopter assaults, with light anti-tank missiles.",
    pio: "Combat engineers: they lay and clear mines, blow bridges and open lanes for the armour.",
    fennek: "Light four-wheeled scout car with a sensor mast – small, quiet and hard to spot.",
    pzh2000: "155 mm self-propelled howitzer, one of the fastest-firing artillery systems in service.",
    mars2: "Tracked multiple rocket launcher; besides rockets it can scatter AT2 anti-tank mines far behind the front.",
    skyranger: "30 mm revolver-cannon air defence on a Boxer, built against drones and helicopters at short range.",
    irist: "Ground-launched IRIS-T missile system for medium-range air defence.",
    tiger: "Franco-German attack helicopter with a mast-mounted sight, anti-tank missiles and Stinger air-to-air missiles. It is to be retired around 2032.",
    lkh: "Light combat helicopter based on the H145M with a five-blade rotor, carrying up to eight Spike ER2 missiles that can be guided onto targets beyond its own line of sight.",
    lkh_rkt: "The same H145M with its alternative load: 70 mm rockets and a 20 mm gun pod against soft targets.",
    nh90: "Medium transport helicopter that moves infantry over rivers and past the enemy line.",
    luna: "Small reconnaissance drone that watches the battlefield from above.",
    lmteam: "A team with loitering munitions – small drones that circle over the area and dive onto a target.",
    leguan: "Tracked bridge layer: it lays an assault bridge over a river in minutes and can pick it up again.",
    kodiak: "Armoured engineer vehicle with a mine plough and clearing equipment.",
    t90m: "Russia's main battle tank with a 125 mm gun, Relikt reactive armour and improved fire control.",
    t80bvm: "Modernised gas-turbine tank – fast, but less well protected than the T-90M.",
    bmp3: "Amphibious infantry fighting vehicle with a 100 mm gun-launcher and a 30 mm cannon; a motor rifle squad rides in the back.",
    btr82a: "Eight-wheeled amphibious armoured personnel carrier with a 30 mm cannon and a motor rifle squad on board.",
    msr: "Motor rifle infantry with Verba shoulder-launched air defence missiles.",
    sappers: "Russian combat engineers for mines, obstacles and demolitions.",
    msta: "152 mm self-propelled howitzer, the backbone of Russian tube artillery.",
    tornados: "300 mm long-range rocket artillery on a wheeled truck.",
    isdm: "Remote mine-laying system that fires mine rockets far ahead of its own troops.",
    gmz3: "Tracked minelayer that lays minefields along its route.",
    pantsir: "Gun and missile air defence on a truck, against drones, helicopters and missiles.",
    torm2: "Tracked short- to medium-range missile air defence system.",
    ka52: "Two-seat attack helicopter with coaxial rotors and anti-tank missiles.",
    orlan: "Small reconnaissance drone, widely used to find targets for the artillery.",
    lancet: "A team with Lancet loitering munitions that hunt vehicles behind the front.",
    mi8: "Robust transport helicopter of the Mi-8 family.",
    vdv: "Russian airborne troops, with Verba air defence missiles.",
    tigr: "Armoured four-wheel-drive vehicle used by reconnaissance units.",
    mtu72: "Bridge layer on a T-72 chassis.",
    bmr3: "Heavily armoured mine-clearing vehicle with a roller trawl.",
    m1e3: "The next Abrams generation – lighter, better networked and with active protection.",
    m1a2: "The current Abrams version with a 120 mm gun and active protection.",
    m2a4: "Bradley infantry fighting vehicle with a 25 mm cannon and TOW anti-tank missiles; it carries a rifle squad.",
    stryker: "Eight-wheeled armoured personnel carrier of the Stryker brigades with a full rifle squad on board.",
    usinf: "US infantry with Javelin anti-tank and Stinger air defence missiles.",
    usab: "Paratroopers of the 82nd Airborne Division.",
    useng: "US combat engineers.",
    jltv: "Joint Light Tactical Vehicle in the reconnaissance role.",
    m109a7: "155 mm self-propelled howitzer.",
    himars: "Wheeled rocket launcher that fires precision-guided rockets at long range.",
    volcano: "Dispenser that scatters anti-tank mines quickly over a wide area.",
    mshorad: "Stryker-based short-range air defence with a cannon and Stinger missiles.",
    nasams: "Medium-range air defence that fires AMRAAM missiles from the ground.",
    ah64e: "The latest Apache, with Hellfire missiles and a 30 mm chain gun.",
    uh60m: "Utility and transport helicopter.",
    mq1c: "Long-endurance reconnaissance drone.",
    swblade: "A team with Switchblade 600 loitering munitions.",
    m1074: "Joint Assault Bridge on an Abrams chassis.",
    m1150: "Assault Breacher Vehicle on an Abrams chassis, with a mine plough and line charges.",
    ztz100: "China's newest tank with a low turret, active protection and networked sensors.",
    ztz99a: "Third-generation Chinese main battle tank with a 125 mm gun.",
    zbd04a: "Tracked infantry fighting vehicle with a 100 mm gun-launcher and a 30 mm cannon; an infantry squad rides in the back.",
    zbl08: "Eight-wheeled amphibious infantry fighting vehicle with an infantry squad on board.",
    plainf: "Mechanised infantry with FN-16 shoulder-launched air defence missiles.",
    plaab: "Airborne infantry of the PLA.",
    plaeng: "PLA combat engineers.",
    csk: "Light armoured four-wheel-drive vehicle used for reconnaissance.",
    pcl181: "155 mm howitzer on a six-wheeled truck – quick to set up and to move.",
    phl16: "Long-range modular multiple rocket launcher.",
    plamine: "Wheeled rocket system that scatters mines at a distance (a generic system in the game).",
    pgl625: "Wheeled short-range air defence with 25 mm guns and missiles.",
    hq17a: "Wheeled short- to medium-range missile air defence.",
    z10: "Chinese attack helicopter with anti-tank missiles.",
    z20: "Medium utility helicopter of the Black Hawk class.",
    ch4: "Medium reconnaissance drone.",
    plalm: "A team with loitering munitions (a generic system in the game).",
    plabridge: "Tracked bridge layer (a generic system in the game).",
    placlear: "Mine-clearing vehicle (a generic system in the game).",
    lrauv: "One-way attack drones launched from far behind the front. Every turn a fresh flight of ten is ready.",
    farp: "Forward arming and refuelling point: fuel and ammunition trucks for helicopters close to the front.",
  };

  // how to play each class
  const PLAY = {
    tank: "Your hardest hitter against armour and the best defence against it. In the open it fires at two hexes; in forests and towns everyone fights at one hex – leave those to the infantry. Tracks are No Go in forests except along a road.",
    ifv: "The all-rounder next to the tanks: its cannon and the squad on board make it strong against infantry. Unlike a tank it does well in towns and broken ground, where the squad dismounts and clears the way – but unlike infantry it cannot dig in. Use it to support attacks, to take villages and to hold ground.",
    apc: "Fast and lightly armoured; its squad lets it clear villages and finish off weakened units. Screen the flanks and reach objectives early – keep it away from tanks and anti-tank weapons. Unlike infantry it cannot dig in.",
    inf: "Infantry holds towns and forests, where the enemy can only fight it from the next hex. Choose Dig in to gain cover (no move and no fire that turn); moving loses it again.",
    para: "Elite infantry: it fights like infantry, digs in, and can be flown by transport helicopters.",
    eng: "Lays hidden minefields next to itself, breaches a lane through enemy mines and finds mines nearby. Engineers can also blow bridges.",
    recon: "Moves in several steps until its move is used up – firing or contact with an enemy next to it ends the move – and under cover: the enemy only spots it from two hexes away (three from UAVs and helicopters) unless it fires. Drive ahead to find targets for the artillery and the Spike ER2, and to find mines next to you – then pull back before the enemy finds you.",
    arty: "Indirect fire from two hexes up to its range, at targets one of your units can see. Stay well behind the front – it is weak at close quarters and every hit on it hurts.",
    mlrs: "Heavy indirect fire with little ammunition. Save it for the targets that matter: air defence, artillery, units on objectives.",
    minelayer: "Lays hidden minefields along the way. Block fords, bridges and the roads the enemy must use, and cover them with fire.",
    spaag: "Air defence fires automatically at every aircraft and drone it can see within reach, also during the enemy's turn. Keep it a little behind the front, over your helicopters and FARPs.",
    sam: "Longer-range air defence with automatic reaction fire, but no weapon against ground targets. Protect it and use it to close the sky over a whole sector.",
    heli: "Flies over everything and fires from pop-up height over the trees; it may move on after firing. It uses fuel for every hex: land at a FARP to refuel and rearm. Check the air defence overlay (T) before you fly into enemy territory.",
    trans: "Picks up an infantry unit from its own or a neighbouring hex, flies it and lands it on open ground or a road. Plan a route around air defence and land out of the enemy's direct fire.",
    uav: "Moves in several steps like a helicopter. Flies high, sees far over forests and hills and finds mines below. Fragile against air defence, and when the fuel runs out it has to land.",
    lm: "Launches its drones at any enemy your side has spotted within reach – no line of sight needed, no return fire.",
    bridge: "Lays a bridge over a neighbouring river hex so that tanks and trucks can cross, and can pick it up again. Bring it under cover – the enemy will try to stop it.",
    clear: "Clears an enemy minefield next to it in two steps: first a lane, then the whole field. Heavily armoured, so it can work under fire.",
    farp: "Helicopters that land on or next to it are refuelled and rearmed in one turn. Hide it from enemy UAVs and keep air defence near it – helicopters on the ground are easy prey.",
    strike: "Under SPECIALS: once per turn the drones strike any enemy you have reconnoitred, anywhere on the map. They fly around known air defence where they can; each air defence system they must pass shoots down at most five of them.",
  };
  const ORDER = ["tank", "ifv", "apc", "inf", "para", "eng", "recon", "arty", "mlrs", "minelayer", "spaag", "sam", "heli", "trans", "uav", "lm", "bridge", "clear", "farp", "strike"];
  function group(t) {
    if (t.strike) return "strike";
    if (t.farp) return "farp";
    if (t.heli) return t.cap ? "trans" : "heli";
    if (t.uav) return "uav";
    if (t.drone) return "lm";
    if (t.bridge) return "bridge";
    if (t.clear === "full") return "clear";
    if (t.mineRemote && !t.ind) return "mlrs";
    if (t.mineLay && !t.engineer) return "minelayer";
    if (t.engineer) return "eng";
    if (t.para) return "para";
    return ORDER.includes(t.icon) ? t.icon : "inf";
  }
  const MOBN = { track: "tracked", wheel: "wheeled", foot: "on foot", air: "air" };

  // the special abilities of one system, from its values
  function notes(t) {
    const N = [];
    if (t.aps) N.push("Active protection: anti-tank missiles hit it only half as often.");
    if (t.amph) N.push("Amphibious: crosses rivers without a bridge (Slow Go).");
    if (t.nlos) N.push("Spike ER2: fires at targets up to four hexes away that any of your units can see – no line of sight of its own needed.");
    if (t.atgm && !t.nlos && t.icon !== "tank" && !t.heli) N.push("Anti-tank missiles make it dangerous to armour.");
    if (t.aam) N.push("Stinger: shoots at enemy helicopters and drones within " + t.aaRange + " hexes, also as reaction fire.");
    if (t.mob === "foot" && t.aaRange) N.push("MANPADS: reaction fire at aircraft and drones on the next hex.");
    if (t.para) N.push("Can jump from a transport aircraft once per battle (SPECIALS: Jump) – the wind may scatter it, and air defence on the flight path fires at the aircraft.");
    if (t.airmobile && !t.para) N.push("Can be flown by transport helicopters.");
    if (t.loadout) N.push("At a FARP it can switch to " + t.loadoutName + ".");
    if (t.mineRemote) N.push("Scatters mines up to " + t.mineRemote + " hexes away; everyone sees them and they neutralise themselves after four turns.");
    if (t.squad) N.push("Squad on board (not shown), fighting mounted or dismounted: +1 attack against infantry in the open; in forests and towns no vehicle penalty against soft targets and more cover than other vehicles.");
    if (t.cap) N.push("Carries one infantry unit.");
    if (t.recon && t.uav) N.push("Every five turns each side receives a new reconnaissance UAV at its own map edge.");
    return N;
  }
  const hx = (n) => n + (n === 1 ? " hex" : " hexes");
  function stats(t) {
    const S = [];
    if (t.strike) {
      S.push(["Flight", "10 drones, ready every turn"], ["Fire range", "the whole map (any reconnoitred enemy)"], ["Attack", "soft " + t.soft + " · hard " + t.hard]);
      return S;
    }
    S.push(["Movement", t.move ? hx(t.move) + " per turn (" + MOBN[t.mob] + ")" : "–"]);
    S.push(["Sight", hx(t.sight) + (t.airSight > t.sight ? " · aircraft and drones " + hx(t.airSight) : "")]);
    const rg = [];
    if (t.range) rg.push("direct " + hx(t.range) + (t.nlos || t.isAir || t.range < 2 ? "" : " (1 in forests and towns)"));
    if (t.ind) rg.push("indirect 2–" + t.ind + " hexes");
    if (t.drone) rg.push("drones " + hx(t.drone));
    if (t.aaRange) rg.push("against aircraft " + hx(t.aaRange));
    S.push(["Fire range", rg.length ? rg.join(" · ") : "no weapon"]);
    const atk = [];
    if (t.soft) atk.push("soft " + t.soft);
    if (t.hard) atk.push("hard " + t.hard);
    if (t.air) atk.push("air " + t.air);
    S.push(["Attack", atk.length ? atk.join(" · ") : "–"]);
    S.push(["Defence", String(t.isAir ? t.airDef : t.def)]);
    const sup = [];
    if (t.ammo) sup.push("ammo " + t.ammo);
    if (t.aam) sup.push("Stinger " + t.aam);
    if (t.fuel) sup.push("fuel " + t.fuel + " (1 per hex)");
    if (t.mines) sup.push("mines " + t.mines);
    if (t.cap) sup.push("carries 1 infantry unit");
    if (sup.length) S.push(["Supply", sup.join(" · ")]);
    S.push(["Cost", t.cost + " prestige"]);
    return S;
  }

  // larger pictures only for the database: the helicopters with their main rotor
  const DBPIC = ["tiger", "lkh", "lkh_rkt", "nh90", "ka52", "mi8", "ah64e", "uh60m", "z10", "z20"];
  const pics = {};
  function picture(id) {
    if (DBPIC.indexOf(id) < 0) return D.sprite(id);
    if (pics[id] === undefined) {
      pics[id] = null;
      const im = new Image(); im.onload = () => { pics[id] = im; }; im.onerror = () => { pics[id] = false; }; im.src = "assets/db/" + id + ".webp?v=" + MG.ASSET_V;
    }
    return pics[id] || (pics[id] === false ? D.sprite(id) : null);
  }

  const TABS = ["DE", "RU", "US", "CN", "*"];
  const tabName = (n) => (n === "*" ? "Specials & FARP" : MG.NATIONS[n].name);
  function listFor(nat) {
    const L = Object.keys(TY).filter((k) => TY[k].nat === nat && DESC[k]);
    return L.map((k, n) => ({ k, n })).sort((a, b) => ORDER.indexOf(group(TY[a.k])) - ORDER.indexOf(group(TY[b.k])) || a.n - b.n).map((o) => o.k);
  }

  const LX = 70, LY = 128, LW = 300, ROW = 25, LH = H - 128 - 92;
  States.database = {
    enter(arg) {
      this.back = (arg && arg.back) || "title";
      this.tab = Math.max(0, TABS.indexOf((arg && arg.nat) || "DE"));
      this.sel = 0; this.scroll = 0; this.t = 0;
    },
    list() { return listFor(TABS[this.tab]); },
    input() {
      const L = this.list(), m = I.mouse;
      const close = () => MG.Main.setState(this.back, this.back === "play" ? { keep: true } : undefined);
      if (I.hit("back")) { close(); return; }
      if (I.hit("down")) this.pick(Math.min(L.length - 1, this.sel + 1));
      if (I.hit("up")) this.pick(Math.max(0, this.sel - 1));
      if (I.hit("right")) this.setTab((this.tab + 1) % TABS.length);
      if (I.hit("left")) this.setTab((this.tab + TABS.length - 1) % TABS.length);
      const rows = Math.floor(LH / ROW);
      if (m.wheel && m.x < LX + LW) this.scroll = U.clamp(this.scroll + m.wheel, 0, Math.max(0, L.length - rows));
      this.buttons = [];
      TABS.forEach((n, k) => this.buttons.push({ label: tabName(n), x: LX + k * 196, y: 76, w: 186, h: 34, size: 15, on: () => this.setTab(k), active: k === this.tab }));
      this.buttons.push({ label: this.back === "play" ? "Back to the battle" : "Back", x: W / 2 - 150, y: H - 70, w: 300, h: 44, on: close });
      if (m.released) {
        for (const b of this.buttons) if (hit(b)) { A.sfx("click"); b.on(); return; }
        if (m.x >= LX && m.x <= LX + LW && m.y >= LY && m.y < LY + rows * ROW) {
          const k = this.scroll + Math.floor((m.y - LY) / ROW);
          if (k < L.length) { A.sfx("click"); this.sel = k; }
        }
      }
    },
    pick(k) {
      const rows = Math.floor(LH / ROW);
      this.sel = k;
      if (k < this.scroll) this.scroll = k;
      if (k >= this.scroll + rows) this.scroll = k - rows + 1;
    },
    setTab(k) { this.tab = k; this.sel = 0; this.scroll = 0; },
    update(dt) { this.t += dt; },
    draw(c) {
      c.fillStyle = "#151a20"; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(20,26,32,0.94)"; c.fillRect(50, 20, W - 100, H - 104);
      D.text(c, "DATABASE", LX, 50, 28, "#ffd36a", "left", 900, D.LOGO);
      D.text(c, "Every system: what it is and how to play it", LX + 190, 52, 15, D.C.dim, "left", 600);
      for (const b of this.buttons || []) {
        if (b.active) { c.fillStyle = D.rgba(TABS[this.tab] === "*" ? "#ffd36a" : D.side(TABS[this.tab]), 0.55); c.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); }
        D.button(c, b, hit(b));
      }
      // the list
      const L = this.list(), rows = Math.floor(LH / ROW);
      c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(LX, LY, LW, rows * ROW);
      let last = null;
      for (let r = 0; r < rows && this.scroll + r < L.length; r++) {
        const k = this.scroll + r, t = TY[L[k]], y = LY + r * ROW;
        const g = group(t);
        if (k === this.sel) { c.fillStyle = "#3b4a5c"; c.fillRect(LX, y, LW, ROW); }
        else if (hit({ x: LX, y, w: LW, h: ROW })) { c.fillStyle = "#2a3542"; c.fillRect(LX, y, LW, ROW); }
        if (g !== last && r > 0) { c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(LX + 6, y, LW - 12, 1); }
        last = g;
        D.text(c, t.name, LX + 10, y + ROW / 2, 14, k === this.sel ? "#ffffff" : D.C.text, "left", k === this.sel ? 700 : 600);
      }
      if (L.length > rows) {
        const h = rows * ROW, bh = Math.max(24, (h * rows) / L.length), by = LY + ((h - bh) * this.scroll) / (L.length - rows);
        c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(LX + LW - 4, by, 3, bh);
      }
      // the selected system
      const id = L[this.sel]; if (!id) return;
      const t = TY[id], X = LX + LW + 30, PIC = 270;
      c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(X, LY, PIC, PIC);
      c.strokeStyle = "#3e4c5a"; c.lineWidth = 1; c.strokeRect(X + 0.5, LY + 0.5, PIC - 1, PIC - 1);
      const img = picture(id);
      if (img) {
        const sz = PIC - 16;
        c.save(); c.translate(X + PIC / 2, LY + PIC / 2);
        c.imageSmoothingQuality = "high";
        c.shadowColor = "rgba(0,0,0,0.6)"; c.shadowBlur = 10; c.shadowOffsetX = 4; c.shadowOffsetY = 6;
        c.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        c.restore();
      } else D.text(c, "loading…", X + PIC / 2, LY + PIC / 2, 14, D.C.dim, "center", 600);
      const TX = X + PIC + 26, TW = W - 70 - TX;
      D.text(c, t.name, TX, LY + 14, 26, "#ffffff", "left", 900);
      let y = LY + 36;
      y += D.para(c, t.cls + (t.nat === "*" ? "" : " · " + MG.NATIONS[t.nat].name), TX, y, 15, TW, "#9fc6e8", 1.25) + 8;
      for (const [k, v] of stats(t)) {
        D.text(c, k, TX, y + 9, 14, D.C.dim, "left", 600);
        const L = D.wrap(c, v, 14, TW - 98);
        L.forEach((l, n) => D.text(c, l, TX + 98, y + 9 + n * 18, 14, D.C.text, "left", 700));
        y += 21 + (L.length - 1) * 18;
      }
      // the texts under the picture, across the whole width
      const BX = X, BW = W - 70 - BX;
      let by = Math.max(LY + PIC + 18, y + 12);
      D.text(c, "What it is", BX, by + 8, 16, "#ffd36a", "left", 800); by += 20;
      by += D.para(c, DESC[id], BX, by, 14, BW, "#dfe6ec", 1.28) + 10;
      D.text(c, "How to play it", BX, by + 8, 16, "#ffd36a", "left", 800); by += 20;
      const tips = [PLAY[group(t)], ...notes(t)].filter(Boolean).join(" ");
      D.para(c, tips, BX, by, 14, BW, "#dfe6ec", 1.28);
      D.text(c, "↑ ↓ choose · ← → nation · Esc back", W - 70, H - 96, 13, D.C.faint, "right", 600);
    },
  };
  MG.DB = { DESC, PLAY, group, listFor, notes, stats, TABS };
})(window.MG);
