// The agency's lodge: a hall to walk around in, with stations for the map table, the armoury, the trophies,
// the archive, the radio and the time chamber.
import * as THREE from "three";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { clamp } from "./noise.js";
import { buildAnchor } from "./weapons.js";
import { FAUNA } from "./data.js";

const RX = 9, RZ = 7, RH = 5.6;          // half width, half depth, height of the hall

export class Lodge {
  constructor(game) {
    this.g = game;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.05, 200);
    this.pos = new THREE.Vector3(0, 0, 4.6); this.yaw = 0; this.pitch = -0.05; this.vel = new THREE.Vector3();
    this.boxes = [];          // obstacles on the floor: [x0, z0, x1, z1]
    this.stations = [];       // { id, name, pos, r, obj }
    this.t = 0;
  }

  async build(base) {
    const S = this.scene, L = new THREE.TextureLoader(), tex = (f, rx = 1, ry = 1) => {
      const t = L.load(base + "lodge/" + f); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
    };
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
    // floor, walls, ceiling
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), std({ map: tex("floor.webp", 5, 4), roughness: 0.6 }));
    floor.rotation.x = -Math.PI / 2; S.add(floor);
    const logs = std({ map: tex("logwall.webp", 4, 2) }), logsN = std({ map: tex("logwall.webp", 5, 2) });
    const wall = (w, mat, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, RH), mat); m.position.set(x, RH / 2, z); m.rotation.y = ry; S.add(m); return m; };
    wall(RX * 2, logsN, 0, RZ, Math.PI);                    // south
    wall(RZ * 2, logs, RX, 0, -Math.PI / 2);                // east
    wall(RZ * 2, logs, -RX, 0, Math.PI / 2);                // west
    // north wall with a wide window onto the mountains
    const view = new THREE.Mesh(new THREE.PlaneGeometry(26, 10.2), new THREE.MeshBasicMaterial({ map: tex("window.webp") }));
    view.position.set(0, 3.4, -RZ - 6); S.add(view);
    const winW = 9, winH = 3.2, winY = 1.1;
    const north = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex("logwall.webp", w / 3.6, h / 2.8) })); m.position.set(x, y, -RZ); S.add(m); };
    north(RX - winW / 2, RH, -(RX + winW / 2) / 2, RH / 2);
    north(RX - winW / 2, RH, (RX + winW / 2) / 2, RH / 2);
    north(winW, winY, 0, winY / 2); north(winW, RH - winY - winH, 0, winY + winH + (RH - winY - winH) / 2);
    const frameMat = std({ color: 0x3a2414, roughness: 0.7 });
    for (let k = 0; k <= 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, winH, 0.18), frameMat); m.position.set(-winW / 2 + (k * winW) / 3, winY + winH / 2, -RZ); S.add(m); }
    for (const y of [winY, winY + winH]) { const m = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.12, 0.14, 0.22), frameMat); m.position.set(0, y, -RZ); S.add(m); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), std({ map: tex("floor.webp", 3, 3), color: 0x8a6a50 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = RH; S.add(ceil);
    const beam = std({ color: 0x4a2e1a, roughness: 0.8 });
    for (let x = -RX + 2; x < RX; x += 3.2) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, RZ * 2), beam); b.position.set(x, RH - 0.2, 0); S.add(b); }
    for (const x of [-RX + 0.2, RX - 0.2]) for (const z of [-RZ + 0.2, RZ - 0.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, RH, 0.4), beam); p.position.set(x, RH / 2, z); S.add(p); }
    // fireplace in the west wall
    const stone = std({ map: tex("stone.webp", 1.5, 2) });
    const fp = new THREE.Mesh(new THREE.BoxGeometry(1.0, RH, 3.2), stone); fp.position.set(-RX + 0.5, RH / 2, 0); S.add(fp);
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 1.6), std({ color: 0x0c0806, roughness: 1 })); hearth.position.set(-RX + 0.72, 0.6, 0); S.add(hearth);
    const mantle = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 3.4), beam); mantle.position.set(-RX + 0.75, 1.75, 0); S.add(mantle);
    this.fireLight = new THREE.PointLight(0xff8a3a, 14, 14, 1.6); this.fireLight.position.set(-RX + 1.3, 0.9, 0); S.add(this.fireLight);
    this.flames = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.1 + Math.random() * 0.08, 0.5, 6), flameMat); f.position.set(-RX + 0.9, 0.3, (k - 3) * 0.17); S.add(f); this.flames.push(f); }
    this.boxes.push([-RX, -1.7, -RX + 1.3, 1.7]);
    // emblem over the fireplace
    const emb = new THREE.Mesh(new THREE.CircleGeometry(0.8, 48), new THREE.MeshStandardMaterial({ map: tex("emblem.webp"), metalness: 0.5, roughness: 0.4 }));
    emb.position.set(-RX + 1.01, 3.1, 0); emb.rotation.y = Math.PI / 2; S.add(emb);
    // rug and armchairs by the fire
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.6), std({ map: tex("rug.webp"), roughness: 1 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, 0.4); S.add(rug);
    const leather = std({ color: 0x5a2e18, roughness: 0.5 });
    for (const z of [-1.6, 1.6]) {
      const ch = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.9), leather); seat.position.y = 0.35; ch.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.9), leather); back.position.set(-0.35, 0.8, 0); ch.add(back);
      for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.18), leather); arm.position.set(0, 0.65, s * 0.45); ch.add(arm); }
      ch.position.set(-RX + 2.6, 0, z); ch.rotation.y = z < 0 ? 0.5 : -0.5; S.add(ch);
      this.boxes.push([-RX + 2.1, z - 0.5, -RX + 3.1, z + 0.5]);
    }
    // chandeliers
    for (const x of [-3.5, 3.5]) {
      const l = new THREE.PointLight(0xffd8a0, 10, 16, 1.4); l.position.set(x, RH - 1.2, 0); S.add(l);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 24), std({ color: 0x2a2018, metalness: 0.6, roughness: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.copy(l.position); S.add(ring);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe0a0 })); b.position.set(x + Math.cos(a) * 0.6, RH - 1.12, Math.sin(a) * 0.6); S.add(b); }
    }
    S.add(new THREE.HemisphereLight(0xffe8d0, 0x3a2a1a, 0.55));
    const sun = new THREE.DirectionalLight(0xffc890, 1.6); sun.position.set(2, 6, -12); sun.target.position.set(0, 0, 2); S.add(sun, sun.target);

    const armLight = new THREE.PointLight(0xffd8a0, 7, 9, 1.5); armLight.position.set(RX - 2.2, 3.4, 0); S.add(armLight);
    const archLight = new THREE.PointLight(0xffd8a0, 5, 8, 1.5); archLight.position.set(-6, 3.2, 4.4); S.add(archLight);
    // ----- stations -----
    // map table in the middle
    const tableWood = std({ color: 0x5a3a20, roughness: 0.6 });
    const table = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 1.9), tableWood); top.position.y = 0.95; table.add(top);
    const map = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.56), std({ map: tex("map.webp"), roughness: 0.9 })); map.rotation.x = -Math.PI / 2; map.position.y = 1.01; table.add(map);
    for (const x of [-1.3, 1.3]) for (const z of [-0.8, 0.8]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), tableWood); leg.position.set(x, 0.47, z); table.add(leg); }
    table.position.set(1.2, 0, -2.6); S.add(table);
    this.boxes.push([1.2 - 1.6, -2.6 - 1.05, 1.2 + 1.6, -2.6 + 1.05]);
    this.station("map", "Map table – assignments and reserves", new THREE.Vector3(1.2, 1.0, -2.6), 2.6);
    // armoury on the east wall: a rack with the weapons the hunter owns
    const rack = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 4.6), tableWood); board.position.set(RX - 0.1, 1.9, 0); rack.add(board);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 4.0), tableWood); counter.position.set(RX - 1.4, 0.5, 0); rack.add(counter);
    S.add(rack); this.boxes.push([RX - 1.9, -2.1, RX, 2.1]);
    this.rackSlots = [];
    ["rifle", "double", "tranq", "camera"].forEach((id, i) => {
      const holder = new THREE.Group(); holder.position.set(RX - 0.32, 2.75 - i * 0.48, 0.2); holder.rotation.y = 0.0; holder.scale.setScalar(2.1); S.add(holder);
      this.rackSlots.push({ id, holder });
    });
    this.sign("ARMOURY", RX - 0.18, 3.55, 0, -Math.PI / 2, 2.2);
    this.station("armoury", "Armoury – weapons and equipment", new THREE.Vector3(RX - 1.4, 1.0, 0), 2.4);
    // archive in the south-west: shelves and a terminal
    const shelf = (x, z, ry) => {
      const g = new THREE.Group(); const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 0.05), tableWood); back.position.set(0, 1.3, -0.17); g.add(back);
      for (const x of [-1.08, 1.08]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.6, 0.4), tableWood); side.position.set(x, 1.3, 0); g.add(side); }
      for (let r = 0; r <= 5; r++) { const board = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.4), tableWood); board.position.set(0, 0.1 + r * 0.5, 0); g.add(board); }
      const bookMats = [0x6a2a1a, 0x2a4a3a, 0x7a5a2a, 0x3a2a4a, 0x5a3a1a, 0x8a7a5a, 0x2a3a5a].map((c) => std({ color: c, roughness: 0.75 }));
      for (let r = 0; r < 5; r++) { let x = -1.0; while (x < 0.95) { const w = 0.05 + Math.random() * 0.05, h = 0.26 + Math.random() * 0.14; if (Math.random() < 0.08) { x += 0.12; continue; } const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.26), bookMats[(Math.random() * bookMats.length) | 0]); b.position.set(x + w / 2, 0.12 + r * 0.5 + h / 2, 0.02); g.add(b); x += w + 0.005; } }
      g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    };
    shelf(-6.5, RZ - 0.25, Math.PI); shelf(-RX + 0.25, 4.6, Math.PI / 2);
    this.boxes.push([-7.7, RZ - 0.6, -5.3, RZ], [-RX, 3.4, -RX + 0.6, 5.8]);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.8), tableWood); desk.position.set(-6.4, 0.4, 5.3); S.add(desk);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshBasicMaterial({ color: 0x4ad0ff })); this.screen.position.set(-6.4, 1.15, 5.55); this.screen.rotation.y = Math.PI; S.add(this.screen);
    const scrFrame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 0.05), std({ color: 0x1a1a1a })); scrFrame.position.set(-6.4, 1.15, 5.6); S.add(scrFrame);
    this.boxes.push([-7.3, 4.8, -5.5, 5.8]);
    this.sign("ARCHIVE", -6.5, 2.95, RZ - 0.15, Math.PI);
    this.station("archive", "Archive – the animals of the past", new THREE.Vector3(-6.4, 1.0, 5.3), 2.2);
    // radio in the north-west
    const radio = new THREE.Group();
    const rdesk = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.85, 1.8), tableWood); rdesk.position.y = 0.42; radio.add(rdesk);
    const set = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 1.2), std({ color: 0x3a4030, roughness: 0.6, metalness: 0.3 })); set.position.set(0, 1.12, 0); radio.add(set);
    this.radioLamps = [];
    for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0x40ff60 })); l.position.set(0.26, 1.25, -0.4 + k * 0.2); radio.add(l); this.radioLamps.push(l); }
    for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), std({ color: 0xd0c8a0, metalness: 0.5 })); d.rotation.z = Math.PI / 2; d.position.set(0.27, 1.0, -0.3 + k * 0.3); radio.add(d); }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.2, 4), std({ color: 0x888888, metalness: 0.8 })); ant.position.set(0, 2.0, 0.45); radio.add(ant);
    radio.position.set(-RX + 0.7, 0, -4.6); S.add(radio);
    this.boxes.push([-RX, -5.6, -RX + 1.2, -3.6]);
    this.sign("RADIO", -RX + 0.05, 2.6, -4.6, Math.PI / 2, 1.4);
    this.station("radio", "Radio – messages from the agency", new THREE.Vector3(-RX + 0.8, 1.0, -4.6), 2.2);
    // time chamber in the north-east
    const ch = buildAnchor(); ch.scale.setScalar(1.15); ch.position.set(6.2, 0, -4.4);
    ch.userData.beam.visible = false; S.add(ch); this.chamber = ch;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, 0.12, 40), std({ color: 0x30343a, metalness: 0.7, roughness: 0.35 })); pad.position.set(6.2, 0.06, -4.4); S.add(pad);
    this.sign("TIME CHAMBER", 6.2, 4.4, -RZ + 0.05, 0, 2.6);
    this.station("chamber", "Time chamber – start the expedition", new THREE.Vector3(6.2, 1.2, -4.4), 2.4);
    // trophies along the south wall
    this.trophyGroup = new THREE.Group(); S.add(this.trophyGroup);
    this.sign("TROPHY HALL", 2.0, 3.3, RZ - 0.05, Math.PI, 2.6);
    this.station("trophies", "Trophy hall – your hunts", new THREE.Vector3(1.5, 1.0, RZ - 1.2), 3.4);
    this.pedestals = [];
    for (let k = 0; k < 6; k++) {
      const x = -3.4 + k * 2.2;
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 1.0), std({ color: 0x2c2118, roughness: 0.5 })); p.position.set(x, 0.45, RZ - 1.0); S.add(p);
      this.boxes.push([x - 0.85, RZ - 1.5, x + 0.85, RZ]);
      this.pedestals.push(new THREE.Vector3(x, 0.9, RZ - 1.0));
    }
  }

  station(id, name, pos, r) { this.stations.push({ id, name, pos, r }); }

  // a carved sign with the station's name
  sign(text, x, y, z, ry, w = 1.8) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 112; const g = c.getContext("2d");
    g.fillStyle = "#3a2412"; g.fillRect(0, 0, 512, 112); g.strokeStyle = "#c89a50"; g.lineWidth = 6; g.strokeRect(6, 6, 500, 100);
    g.fillStyle = "#f0d090"; g.font = "bold 54px Cinzel, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 60);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * 112) / 512), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
    m.position.set(x, y, z); m.rotation.y = ry; this.scene.add(m); return m;
  }

  // bronze statuettes of the latest trophies, one per pedestal
  showTrophies(trophies, models) {
    this.trophyGroup.clear();
    const bronze = new THREE.MeshStandardMaterial({ color: 0x8a5a2a, metalness: 0.85, roughness: 0.38 });
    const list = trophies.slice(-this.pedestals.length);
    list.forEach((t, i) => {
      const m = models[t.sp]; if (!m) return;
      const root = SkeletonUtils.clone(m.proto);
      root.traverse((o) => { if (o.isMesh) { o.material = bronze; o.frustumCulled = false; } });
      const k = 1.45 / m.sp.length;            // a statuette about 1.45 m long
      root.scale.setScalar(k);
      const g = new THREE.Group(); g.add(root);
      g.position.copy(this.pedestals[i]); g.rotation.y = Math.PI / 2 + 0.35;
      // plaque
      const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d");
      x.fillStyle = "#b08a48"; x.fillRect(0, 0, 512, 128); x.fillStyle = "#2a1a08"; x.font = "bold 44px serif"; x.textAlign = "center";
      x.fillText(FAUNA[t.sp].name, 256, 54); x.font = "30px serif"; x.fillText(`${Math.round(t.size * 100)} % · ${t.zone} · ${t.dist} m`, 256, 100);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.6, roughness: 0.4 }));
      plaque.position.set(this.pedestals[i].x, 0.55, this.pedestals[i].z - 0.51); plaque.rotation.y = Math.PI;
      this.trophyGroup.add(g, plaque);
    });
  }
  // the rack shows only what the hunter owns
  showWeapons(owned) { for (const s of this.rackSlots) s.holder.visible = owned.includes(s.id); }
  // the rack shows the same models as the hunter's hands
  setModels(models) { for (const s of this.rackSlots) if (models[s.id] && !s.holder.children.length) { const m = models[s.id].clone(true); m.visible = true; s.holder.add(m); } }

  enter() { this.pos.set(0.5, 0, 4.4); this.yaw = 0; this.pitch = -0.08; this.vel.set(0, 0, 0); }

  turn(dy, dp) { this.yaw -= dy; this.pitch = clamp(this.pitch - dp, -1.3, 1.3); }
  look(dx, dy, sens) { this.yaw -= dx * sens; this.pitch = clamp(this.pitch - dy * sens, -1.3, 1.3); }

  // the station the hunter looks at and is close to
  focus() {
    const cam = this.camera, dir = cam.getWorldDirection(new THREE.Vector3());
    let best = null;
    for (const s of this.stations) {
      const to = s.pos.clone().sub(cam.position), d = to.length();
      if (d > s.r + 1.6) continue;
      const dot = to.normalize().dot(dir);
      if (dot > 0.72 && (!best || dot > best.dot)) best = { s, dot };
    }
    return best && best.s;
  }

  update(dt, input, active) {
    this.t += dt;
    let mx = 0, mz = 0;
    if (active) { if (input.f) mz -= 1; if (input.b) mz += 1; if (input.l) mx -= 1; if (input.r) mx += 1; mx += input.mx; mz += input.mz; }
    const ml = Math.hypot(mx, mz), sp = input.run ? 4.2 : 2.4;
    const want = new THREE.Vector3();
    if (ml) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); want.set((mx * c + mz * s) / ml, 0, (-mx * s + mz * c) / ml).multiplyScalar(sp * Math.min(1, ml)); }
    this.vel.lerp(want, Math.min(1, dt * 10));
    this.pos.addScaledVector(this.vel, dt);
    // walls and furniture
    const r = 0.35;
    this.pos.x = clamp(this.pos.x, -RX + 0.4, RX - 0.4); this.pos.z = clamp(this.pos.z, -RZ + 0.4, RZ - 0.4);
    for (const [x0, z0, x1, z1] of this.boxes) {
      if (this.pos.x > x0 - r && this.pos.x < x1 + r && this.pos.z > z0 - r && this.pos.z < z1 + r) {
        const opts = [[this.pos.x - (x0 - r), "x", x0 - r], [(x1 + r) - this.pos.x, "x", x1 + r], [this.pos.z - (z0 - r), "z", z0 - r], [(z1 + r) - this.pos.z, "z", z1 + r]];
        opts.sort((a, b) => a[0] - b[0]); this.pos[opts[0][1]] = opts[0][2];
      }
    }
    // the lodge's chamber: the camera-height bob, fire, lamps
    const cam = this.camera;
    this.bob = (this.bob || 0) + this.vel.length() * dt * 2.6;
    cam.position.set(this.pos.x, 1.68 + Math.sin(this.bob * Math.PI) * 0.02 * Math.min(1, this.vel.length() / 2), this.pos.z);
    cam.rotation.order = "YXZ"; cam.rotation.set(this.pitch, this.yaw, 0);
    this.fireLight.intensity = 12 + Math.sin(this.t * 9) * 2 + Math.sin(this.t * 23) * 1.5;
    this.flames.forEach((f, i) => { f.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(this.t * (6 + i) + i)); f.position.y = 0.3 + f.scale.y * 0.2; });
    this.radioLamps.forEach((l, i) => { l.visible = Math.sin(this.t * (2 + i * 0.7) + i) > -0.3; });
    const u = this.chamber.userData, ready = this.g.ready ? 1 : 0.35;
    u.ring.rotation.z += dt * (0.4 + ready); u.ring2.rotation.z -= dt * 0.3; u.light.intensity = (3 + 5 * ready) * (0.8 + 0.2 * Math.sin(this.t * 3));
    u.ring.material.opacity = 0.5 + 0.4 * ready;
    this.screen.material.color.setHSL(0.55, 0.8, 0.45 + 0.05 * Math.sin(this.t * 2));
  }
}
