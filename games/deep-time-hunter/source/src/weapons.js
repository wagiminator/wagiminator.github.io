// First-person models of the weapons that are built in code (the bolt-action rifle is a model file).
// View units: the weapon points along -Z, the grip near the origin.
import * as THREE from "three";

function woodTexture(base = [92, 52, 26], grain = 0.35) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 90; i++) {
    const y = Math.random() * 64, a = Math.random() * grain;
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? "30,14,6" : "150,95,50"},${a})`; g.lineWidth = 0.6 + Math.random() * 1.6;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 2.5 + (Math.random() - 0.5));
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const steel = () => new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.85, roughness: 0.38 });
const bright = () => new THREE.MeshStandardMaterial({ color: 0x9a968c, metalness: 0.9, roughness: 0.3 });

// a side profile (y, z points) extruded to a given width along x
function profile(points, width, mat) {
  const s = new THREE.Shape();
  points.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelThickness: width * 0.18, bevelSize: width * 0.18, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -width / 2);
  g.rotateY(Math.PI / 2);     // shape x -> world -z ... z -> x
  const m = new THREE.Mesh(g, mat);
  m.scale.z = -1;             // the shape's first axis runs toward the stock (+z)
  return m;
}
function tube(r, len, mat, z0, x = 0, y = 0, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.rotation.x = Math.PI / 2; m.position.set(x, y, z0 - len / 2);
  return m;
}
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

export function buildDouble() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ map: woodTexture([88, 46, 22]), roughness: 0.45, metalness: 0 });
  const st = steel(), br = bright();
  g.add(tube(0.012, 0.5, st, -0.06, -0.0125, 0.028), tube(0.012, 0.5, st, -0.06, 0.0125, 0.028));
  g.add(box(0.008, 0.008, 0.48, st, 0, 0.042, -0.31));                       // rib
  g.add(box(0.006, 0.01, 0.01, br, 0, 0.05, -0.54));                         // front bead
  g.add(box(0.03, 0.012, 0.012, st, 0, 0.05, -0.12));                        // express sight
  g.add(box(0.05, 0.05, 0.11, br, 0, 0.012, -0.005));                         // action (engraved, bright)
  g.add(box(0.034, 0.03, 0.2, wood, 0, 0.004, -0.17));                        // forend
  g.add(profile([[0.05, 0.03], [0.1, 0.02], [0.17, -0.02], [0.42, -0.04], [0.43, -0.11], [0.40, -0.12], [0.2, -0.07], [0.13, -0.06], [0.09, -0.035], [0.05, -0.02]], 0.036, wood));
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.003, 6, 16, Math.PI), st);
  guard.rotation.set(0, Math.PI / 2, Math.PI); guard.position.set(0, -0.016, 0.02); g.add(guard);
  g.add(box(0.004, 0.02, 0.004, st, 0, -0.022, 0.018));                       // trigger
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.028, -0.56); g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

export function buildDartRifle() {
  const g = new THREE.Group(), poly = new THREE.MeshStandardMaterial({ color: 0x4a5236, roughness: 0.8, metalness: 0 });
  const st = steel();
  g.add(tube(0.009, 0.55, st, -0.06, 0, 0.03));
  g.add(tube(0.014, 0.26, new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.8, roughness: 0.35 }), -0.08, 0, 0.0));  // CO2 tube
  g.add(box(0.03, 0.045, 0.14, st, 0, 0.022, -0.01));                                             // receiver
  g.add(box(0.024, 0.026, 0.06, new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.5 }), 0, 0.062, -0.02));  // red-dot sight
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.009, 16), new THREE.MeshBasicMaterial({ color: 0x401010 }));
  lens.position.set(0, 0.062, 0.011); g.add(lens);
  g.add(box(0.006, 0.006, 0.03, st, 0.022, 0.03, 0.03));                                         // bolt handle
  g.add(profile([[0.06, 0.03], [0.12, 0.012], [0.16, -0.03], [0.4, -0.035], [0.41, -0.1], [0.38, -0.11], [0.2, -0.065], [0.11, -0.065], [0.08, -0.03], [0.06, -0.01]], 0.034, poly));
  const dart = new THREE.Group();                                                                 // the loaded dart shows behind the open breech
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.03, -0.62); g.add(muzzle);
  g.userData.muzzle = muzzle; g.userData.dart = dart;
  return g;
}

export function buildCamera() {
  const g = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.1 });
  const white = new THREE.MeshStandardMaterial({ color: 0xd8d6d0, roughness: 0.45, metalness: 0.05 });
  g.add(box(0.13, 0.095, 0.075, black, 0, 0.0, 0.02));                         // body
  g.add(box(0.05, 0.035, 0.05, black, 0, 0.065, 0.015));                       // prism hump
  g.add(box(0.035, 0.085, 0.05, black, 0.07, -0.005, 0.02));                   // grip
  g.add(tube(0.038, 0.06, black, -0.015, 0, 0.0, 24));                         // mount
  g.add(tube(0.042, 0.2, white, -0.075, 0, 0.0, 24));                          // lens barrel
  g.add(tube(0.044, 0.05, black, -0.12, 0, 0.0, 24));                          // zoom ring
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.046, 0.08, 24, 1, true), black);
  hood.rotation.x = -Math.PI / 2; hood.position.set(0, 0, -0.315); g.add(hood);
  g.add(box(0.012, 0.008, 0.008, new THREE.MeshBasicMaterial({ color: 0xc01818 }), 0, 0.043, -0.18));   // red ring mark
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, -0.36); g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// a flying tranquilliser dart in the world
export function buildDartProjectile() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.7, roughness: 0.3 }));
  body.rotation.x = Math.PI / 2; g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xe03010, roughness: 0.6 }));
  tail.rotation.x = -Math.PI / 2; tail.position.z = 0.07; g.add(tail);
  return g;
}

// the time anchor: a tripod with a ring of light and a beam into the sky
export function buildAnchor() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x6c7078, metalness: 0.8, roughness: 0.35 });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2, leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 8), metal);
    leg.position.set(Math.sin(a) * 0.55, 1.1, Math.cos(a) * 0.55); leg.rotation.set(Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45); g.add(leg);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.5, 16), metal); core.position.y = 2.2; g.add(core);
  const glow = new THREE.MeshBasicMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.9 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 10, 48), glow); ring.rotation.x = Math.PI / 2; ring.position.y = 2.2; g.add(ring);
  const ring2 = ring.clone(); ring2.scale.setScalar(1.6); ring2.position.y = 0.05; g.add(ring2);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x9feaff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 160, 24, 1, true), beamMat); beam.position.y = 82; g.add(beam);
  const light = new THREE.PointLight(0x8fe8ff, 6, 25, 1.5); light.position.y = 2.4; g.add(light);
  g.userData = { ring, ring2, beam, light };
  return g;
}

// a ladder stand of rough timber, about 4 m high
export function buildStand() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture([110, 84, 56], 0.5), roughness: 0.9 });
  const post = (x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 4.4, 7), wood); m.position.set(x, 2.2, z); g.add(m); };
  post(-0.6, -0.6); post(0.6, -0.6); post(-0.6, 0.6); post(0.6, 0.6);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.6), wood); floor.position.y = 4.0; g.add(floor);
  for (const [x, z, w, d] of [[0, -0.8, 1.6, 0.06], [0, 0.8, 1.6, 0.06], [-0.8, 0, 0.06, 1.6]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), wood); r.position.set(x, 4.9, z); g.add(r); }
  for (let k = 0; k < 9; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.6), wood); r.position.set(0.85, 0.45 * k + 0.3, 0); g.add(r); }
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.2, 0.06), wood); rail1.position.set(0.85, 2.1, -0.32); g.add(rail1);
  const rail2 = rail1.clone(); rail2.position.z = 0.32; g.add(rail2);
  return g;
}
