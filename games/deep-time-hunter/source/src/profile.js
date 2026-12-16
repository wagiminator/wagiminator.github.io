// The hunter's profile: money, owned kit, finished missions, trophies, archive. Kept in localStorage,
// exportable as a file.
import { MISSIONS, WEAPONS, GEAR, rankOf, RESERVES } from "./data.js";

const KEY = "dth.profile";

export function newProfile() {
  return {
    v: 1, money: 2000, created: Date.now(),
    stars: {},                 // mission id -> best stars (1..3)
    weapons: ["rifle", "camera"],
    gear: { binoculars: 1, scanner: 1, pack: 1, flare: 2, medkit: 1 },   // keep: level, use: count
    loadout: { weapons: ["rifle", "camera"], gear: ["binoculars", "scanner", "flare", "medkit"] },
    trophies: [], codex: {}, paradox: {}, licenses: ["hellcreek"], radioSeen: 0,
    stats: { expeditions: 0, shots: 0, hits: 0, kills: 0, photos: 0, samples: 0, deaths: 0 },
  };
}

export function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null");
    if (p && p.v === 1) return Object.assign(newProfile(), p);
  } catch (e) { /* no storage or broken data */ }
  return newProfile();
}
export function saveProfile(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* no storage */ } }

export function exportProfile(p) {
  const blob = new Blob([JSON.stringify(p, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "deep-time-hunter-save.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function importProfile(file) {
  return file.text().then((t) => { const p = JSON.parse(t); if (!p || p.v !== 1) throw new Error("not a Deep Time Hunter save"); return Object.assign(newProfile(), p); });
}

// ---------- questions about the profile ----------
export const doneCount = (p, reserve) => MISSIONS.filter((m) => m.reserve === reserve && p.stars[m.id]).length;
export const totalStars = (p) => Object.values(p.stars).reduce((a, b) => a + b, 0);
export const rank = (p) => rankOf(totalStars(p));
export function missionOpen(p, m) { return (m.unlockAfter || 0) <= doneCount(p, m.reserve); }
export function reserveOpen(p, id) { return p.licenses.includes(id); }

export function carryCap(p) { return GEAR.pack.levels[(p.gear.pack || 1) - 1].cap; }
export function loadWeight(p) {
  let w = 0;
  for (const id of p.loadout.weapons) w += WEAPONS[id].weight;
  for (const id of p.loadout.gear) w += GEAR[id].weight;
  return Math.round(w * 10) / 10;
}
export function scannerRange(p) { return GEAR.scanner.levels[(p.gear.scanner || 1) - 1].range; }
export function scannerSize(p) { return !!GEAR.scanner.levels[(p.gear.scanner || 1) - 1].size; }

export function codexNote(p, sp, what) {
  const c = p.codex[sp] || (p.codex[sp] = { seen: 0, photo: 0, killed: 0, sample: 0 });
  const first = !c[what];
  c[what]++;
  return first;
}
export function reserveName(id) { return RESERVES[id] ? RESERVES[id].name : id; }
