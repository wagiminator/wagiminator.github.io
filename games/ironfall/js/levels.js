/* Ironfall: worlds, stages and the loader for the maps (js/maps.js) */
"use strict";

(function (XA) {
  const P = XA.Phys, T = P.T, TL = P.TL;
  const Levels = (XA.Levels = {});

  const WORLDS = [
    { key: "frontier", name: "Alien Frontier", music: "level1", air: ["wasp", "swarm", "swarm", "bomber", "gunship"] },
    { key: "crystal", name: "Crystal Caverns", music: "level2", air: ["wasp", "orb"] },
    { key: "hive", name: "Bio Hive", music: "level3", air: ["wasp", "wasp", "orb"] },
    { key: "factory", name: "Steel Foundry", music: "level4", air: ["jetpack", "swarm"] },
    { key: "core", name: "Machine Core", music: "level5", air: ["lancer", "jetpack", "lancer", "swarm"] },
    { key: "abyss", name: "Sunken City", music: "dive", air: ["piranha"] },
  ];
  const STAGES = [
    { world: 0, far: 0, name: "Landing Zone", sub: "Cross the canyon – through the sky or through the caves." },
    { world: 0, far: 1, name: "Sunset Ridge", sub: "Climb the mountain. Something huge is waiting on its summit.", boss: "fist", music: "ridge" },
    { world: 1, far: 2, name: "The Big Fall", sub: "Follow the chasm down to where the rocks begin to glow." },
    { world: 1, far: 3, name: "Drowned Temple", sub: "Red switches open the gates. The widow sleeps below.", boss: "widow", music: "temple" },
    { world: 5, far: 10, name: "Sunken City", sub: "The suit can dive. Two switches open the way through the drowned streets." },
    { world: 2, far: 4, name: "Hive Gate", sub: "The walls are alive – and they are hungry." },
    { world: 2, far: 5, name: "Brood Chamber", sub: "The corridors wind inwards, towards the heart of the swarm.", boss: "hivemind", music: "brood" },
    { world: 3, far: 6, name: "Steel Foundry", sub: "Belts, presses and molten steel. Keep moving." },
    { world: 3, far: 7, name: "Assembly Tower", sub: "Under the roof the factory builds its biggest war machine.", boss: "titan", music: "tower" },
    { world: 4, far: 8, name: "Reactor Run", sub: "Jetpack on! Fly through the supply tunnel. Something huge guards its end.", boss: "dreadnought", music: "fly" },
    { world: 4, far: 8, name: "Core Access", sub: "All the way up: fans, lifts and gates." },
    { world: 4, far: 9, name: "The Overmind", sub: "End it.", boss: "overmind", music: "brain" },
  ];
  // how hard a stage is (0 to 4) and the number of its spoken name
  STAGES.forEach((s, i) => { s.diff = [0, 0.3, 0.8, 1.1, 1.3, 1.8, 2.2, 2.7, 3, 3.2, 3.6, 4][i]; s.voice = i < 4 ? "v_stage" + (i + 1) : i === 4 ? "v_sunken" : "v_stage" + i; });
  Levels.WORLDS = WORLDS;
  Levels.STAGES = STAGES;

  function unpack(s, n) {
    const a = new Uint8Array(n), re = /([A-Z])(\d*)/g;
    let m, i = 0;
    while ((m = re.exec(s))) { const c = m[2] ? +m[2] : 1; a.fill(m[1].charCodeAt(0) - 65, i, i + c); i += c; }
    return a;
  }
  const px = (x) => x * T + T / 2;

  Levels.build = function (index) {
    const st = STAGES[index], M = XA.MAPS[index], n = M.w * M.h;
    const lv = { index, stage: st, world: WORLDS[st.world], w: M.w, h: M.h, roof: !!M.roof, bottom: true, jet: !!M.jet, swim: !!M.swim, tiles: unpack(M.t, n), back: unpack(M.b, n), theme: st.world };
    lv.start = { x: px(M.start[0]), y: M.start[1] * T };
    lv.exit = M.exit ? { x: px(M.exit[0]), y: M.exit[1] * T } : null;
    lv.arena = M.arena ? { x0: M.arena[0] * T, x1: (M.arena[0] + M.arena[2]) * T, floor: M.arena[1] * T, boss: st.boss } : null;
    lv.goal = lv.exit || { x: (lv.arena.x0 + lv.arena.x1) / 2, y: lv.arena.floor };
    lv.spawns = M.spawns.map(([type, x, y]) => ({ type, x: px(x), y: y * T }));
    lv.items = M.items.map(([type, x, y]) => ({ type, x: px(x), y: px(y) }));
    lv.prizes = new Map(M.prizes.map(([x, y, item]) => [y * M.w + x, { item, hp: 3 }]));
    lv.checkpoints = M.cps.map(([x, y]) => ({ x: px(x), y: y * T }));
    lv.movers = M.movers;
    lv.crushers = M.crushers.map(([x, top, fl, w, phase]) => ({ x: x * T, top: top * T, floor: fl * T, w: w * T, phase }));
    lv.fans = M.fans.map(([x, yt, w, yb]) => ({ x0: x * T, y0: yt * T, x1: (x + w) * T, y1: yb * T }));
    lv.fields = M.fields.map(([x, y0, y1, phase]) => ({ x: px(x), y0: y0 * T, y1: y1 * T, phase }));
    lv.currents = (M.currents || []).map(([x, y, w, h, vx, vy]) => ({ x0: x * T, y0: y * T, x1: (x + w) * T, y1: (y + h) * T, vx, vy }));
    lv.switches = M.switches.map(([id, x, y]) => ({ id, x: px(x), y: px(y), on: false }));
    lv.gates = M.gates;
    lv.deco = M.deco;
    lv.falls = M.falls.map(([x, y, h, w]) => ({ x: x * T, y: y * T, h: h * T, w: w * T }));
    lv.blockHp = new Map();
    lv.time = Math.round((220 + M.way * 0.85) / 10) * 10;
    lv.seen = new Uint8Array(Math.ceil(M.w / 4) * Math.ceil(M.h / 4));
    lv.chunks = new Map();
    computeDepth(lv);
    return lv;
  };

  /* distance of every rock tile to the nearest open tile (chamfer transform): deep rock is drawn darker */
  const rocky = (id) => id === 1 || id === 2 || id === 7 || id === 15 || id === 12;
  function computeDepth(lv) {
    const w = lv.w, h = lv.h, t = lv.tiles, d = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) d[i] = rocky(t[i]) ? 99 : 0;
    const A = 1, D = 1.4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!d[i]) continue;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + A);
      if (y > 0) { v = Math.min(v, d[i - w] + A); if (x > 0) v = Math.min(v, d[i - w - 1] + D); if (x < w - 1) v = Math.min(v, d[i - w + 1] + D); }
      d[i] = v;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x; if (!d[i]) continue;
      let v = d[i];
      if (x < w - 1) v = Math.min(v, d[i + 1] + A);
      if (y < h - 1) { v = Math.min(v, d[i + w] + A); if (x < w - 1) v = Math.min(v, d[i + w + 1] + D); if (x > 0) v = Math.min(v, d[i + w - 1] + D); }
      d[i] = v;
    }
    lv.depth = d;
  }
  Levels.setTile = function (lv, x, y, id) {
    if (x < 0 || x >= lv.w || y < 0 || y >= lv.h) return;
    lv.tiles[y * lv.w + x] = id;
    XA.Theme.dirty(lv, x, y);
  };
})(window.XA);
