// The lodge's panels: map table (assignments, free hunt, licences), armoury, trophies, archive, radio,
// menu with settings and the save, the results after an expedition.
import { ERAS, RESERVES, FAUNA, WEAPONS, GEAR, MISSIONS, RESERVE_FAUNA, RADIO, RANKS, AGENCY } from "./data.js";
import { doneCount, totalStars, rank, missionOpen, carryCap, loadWeight, scannerRange, saveProfile, exportProfile, importProfile, newProfile } from "./profile.js";
import { clamp } from "./noise.js";
import { btn, keyName, keyText, padActive } from "./pad.js";

const $ = (id) => document.getElementById(id);
const cr = (n) => `<span class="money">${Math.round(n).toLocaleString("en-US")} Cr</span>`;
const starsHtml = (n, of = 3) => `<span class="stars">${"★".repeat(n)}<i>${"★".repeat(of - n)}</i></span>`;
const TYPE = { photo: "Photo", kill: "Hunt", stalk: "Stalk", tranq: "Sample", survive: "Survive" };
export const TIMES = [[0.12, "Dawn"], [0.28, "Morning"], [0.5, "Noon"], [0.86, "Evening"]];

export function missionGoal(m) {
  const n = FAUNA[m.target].name;
  if (m.type === "photo") return `Photograph ${m.minCount > 1 ? m.minCount + "× " : ""}${n}${m.maxDist ? ` closer than ${m.maxDist} m` : ""}`;
  if (m.type === "stalk") return `Get within ${m.maxDist} m of a ${n} unnoticed`;
  if (m.type === "tranq") return `Dart a ${n} and take a sample (hold ${keyName("E")})`;
  let s = `Take a ${n}`;
  if (m.minSize) s += ` of ≥ ${Math.round(m.minSize * 100)} % size`;
  if (m.minDist) s += ` from > ${m.minDist} m`;
  if (m.zones) s += ` · head or heart`;
  return s;
}

export class UI {
  constructor(game) { this.g = game; this.tab = { map: "missions", armoury: "weapons" }; }
  get p() { return this.g.profile; }
  save() { saveProfile(this.p); }

  open(html, wide = true) {
    this.g.panelOpen = true;
    $("screen").classList.remove("hidden");
    $("panel").className = "panel" + (wide ? " wide" : "");
    $("panel").innerHTML = html;
    $("panel").scrollTop = 0;
    const c = $("panel").querySelector(".close"); if (c) c.onclick = () => this.g.closePanel();
  }
  on(sel, fn) { $("panel").querySelectorAll(sel).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); fn(b, e); })); }
  head(title, sub) { return `<button class="close">✕ Close</button><h1 style="font-size:34px;text-align:left">${title}</h1>${sub ? `<div class="sub" style="text-align:left">${sub}</div>` : ""}`; }
  tabs(group, list) { return `<div class="tabs">${list.map(([id, l]) => `<button data-tab="${id}" class="${this.tab[group] === id ? "on" : ""}">${l}</button>`).join("")}</div>`; }
  bindTabs(group, redraw) { this.on("[data-tab]", (b) => { this.tab[group] = b.dataset.tab; redraw(); }); }

  station(id) {
    ({ map: () => this.mapTable(), armoury: () => this.armoury(), trophies: () => this.trophies(), archive: () => this.archive(), radio: () => this.radio(), chamber: () => this.chamber() })[id]();
  }

  // ---------- map table ----------
  mapTable() {
    const p = this.p, t = this.tab.map;
    let body = "";
    if (t === "missions") body = this.missionsHtml();
    else if (t === "free") body = this.freeHtml();
    else body = this.erasHtml();
    this.open(this.head("Map Table", `${AGENCY} · ${rank(p).name} · ${totalStars(p)} ★ · ${cr(p.money)}`) +
      this.tabs("map", [["missions", "Assignments"], ["free", "Free Hunt"], ["eras", "Eras and Licences"]]) + body);
    this.bindTabs("map", () => this.mapTable());
    const g = this.g;
    this.on("[data-mission]", (b) => {
      const m = MISSIONS.find((x) => x.id === b.dataset.mission);
      g.plan = { mission: m.id, reserve: m.reserve, time: g.plan && g.plan.time != null ? g.plan.time : 0.28 };
      g.updateLodgeHud(); this.mapTable();
    });
    this.on("[data-time]", (b) => { if (g.plan) g.plan.time = +b.dataset.time; g.free.time = +b.dataset.time; this.mapTable(); });
    this.on("[data-sandbox]", () => { g.free.sandbox = !g.free.sandbox; this.mapTable(); });
    this.on("[data-count]", (b) => { const [sp, v] = b.dataset.count.split(":"); g.free.counts[sp] = +v; this.mapTable(); });
    this.on("[data-freego]", () => {
      const avail = this.freeSpecies();
      const counts = {}; for (const sp of avail) if (g.free.counts[sp] > 0) counts[sp] = g.free.counts[sp];
      if (!Object.keys(counts).length) { g.msg("Choose at least one animal"); return; }
      g.plan = { free: { counts, sandbox: g.free.sandbox }, reserve: "hellcreek", time: g.free.time };
      g.updateLodgeHud(); this.mapTable();
    });
    this.on("[data-license]", (b) => {
      const id = b.dataset.license, r = RESERVES[id];
      if (p.money < r.license) return;
      p.money -= r.license; p.licenses.push(id); this.save(); this.mapTable();
    });
  }
  missionsHtml() {
    const p = this.p, g = this.g, res = "hellcreek", done = doneCount(p, res);
    const sel = g.plan && g.plan.mission;
    const cards = MISSIONS.filter((m) => m.reserve === res).map((m) => {
      const open = missionOpen(p, m), st = p.stars[m.id] || 0;
      if (!open) return `<div class="card locked"><h3>Sealed contract</h3><p class="meta">Opens after ${m.unlockAfter} assignments in ${RESERVES[res].name} (${done} done).</p></div>`;
      const pay = st ? Math.round(m.reward * 0.5) : m.reward;
      const need = m.needs && !p.weapons.includes(m.needs) ? `<p class="neg">Needs the ${WEAPONS[m.needs].name} (armoury).</p>` : "";
      return `<div class="card ${sel === m.id ? "sel" : ""}"><h3>${m.title}</h3>
        <p class="meta">${TYPE[m.type]} · ${FAUNA[m.target].name} · ${starsHtml(st)}</p>
        <p>${keyText(m.brief)}</p>${need}
        <p class="meta">Pay ${cr(pay)}${st ? " (repeat)" : ""} · ★★ clean · ★★★ also within ${m.par} min</p>
        <button data-mission="${m.id}" class="${sel === m.id ? "on" : ""}">${sel === m.id ? "Accepted" : "Accept"}</button></div>`;
    }).join("");
    const t = g.plan ? g.plan.time : 0.28;
    return `<h2>${RESERVES[res].name} <span class="small">${RESERVES[res].age}</span></h2><p class="small">${RESERVES[res].text}</p>
      <div class="row"><span class="small">Time window:</span>${TIMES.map(([v, l]) => `<button data-time="${v}" class="${Math.abs(t - v) < 0.01 ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="cards">${cards}</div>
      <p class="small">Accept an assignment, check your kit in the armoury and step into the time chamber. Only the animal the scanner names may be killed – anything else costs a fine.</p>`;
  }
  freeSpecies() {
    const p = this.p, done = doneCount(p, "hellcreek");
    return RESERVE_FAUNA.hellcreek.filter((f) => this.g.free.sandbox || f.after <= done || (p.codex[f.sp] && p.codex[f.sp].seen)).map((f) => f.sp);
  }
  freeHtml() {
    const g = this.g, F = g.free, avail = this.freeSpecies();
    const presets = (sp) => (sp === "rex" ? [[0, "none"], [1, "one"], [2, "two"], [3, "three"]] : [[0, "none"], [2, "few"], [6, "normal"], [12, "many"]]);
    const rows = RESERVE_FAUNA.hellcreek.map((f) => {
      const ok = avail.includes(f.sp);
      if (!ok) return `<tr><td class="k">?</td><td class="small">not yet discovered by the scanner</td></tr>`;
      if (F.counts[f.sp] == null) F.counts[f.sp] = f.sp === "rex" ? 1 : f.sp === "ankylo" ? 2 : 6;
      return `<tr><td class="k">${FAUNA[f.sp].name}</td><td>${presets(f.sp).map(([v, l]) => `<button data-count="${f.sp}:${v}" class="${F.counts[f.sp] === v ? "on" : ""}" style="font-size:15px;padding:3px 10px">${l}</button>`).join(" ")}</td></tr>`;
    }).join("");
    const isSel = g.plan && g.plan.free;
    return `<p class="small">Hunt as you like: no assignment, no money, no fines. Trophies are kept apart in the hall, marked “free hunt”. Weapons and equipment come from your loadout in the armoury – in the sandbox everything is available.</p>
      <h2>Reserve</h2><div class="row"><button class="on">${RESERVES.hellcreek.name}</button><span class="small">more reserves open with the licences</span></div>
      <h2>Animals</h2><table>${rows}</table>
      <h2>Time window</h2><div class="row">${TIMES.map(([v, l]) => `<button data-time="${v}" class="${Math.abs(F.time - v) < 0.01 ? "on" : ""}">${l}</button>`).join("")}</div>
      <h2>Sandbox</h2><div class="row"><button data-sandbox class="${F.sandbox ? "on" : ""}">${F.sandbox ? "On" : "Off"}</button><span class="small">every animal, every weapon and all equipment, the full scanner</span></div>
      <button class="go" data-freego>${isSel ? "FREE HUNT SET – UPDATE" : "SET UP THIS FREE HUNT"}</button>`;
  }
  erasHtml() {
    const p = this.p;
    return ERAS.map((e) => `<h2>${e.name}</h2><div class="cards">${e.reserves.map((id) => {
      const r = RESERVES[id], own = p.licenses.includes(id);
      const btn = own ? `<p class="pos">Licensed</p>` : !r.ready ? `<p class="meta">Survey under way – licence ${cr(r.license || e.license)}</p>` :
        `<button data-license="${id}" ${p.money < r.license ? "disabled" : ""}>Buy licence ${cr(r.license)}</button>`;
      return `<div class="card ${own ? "" : "locked"}"><h3>${r.name}</h3><p class="meta">${r.age}</p>${r.text ? `<p>${r.text}</p>` : ""}${btn}</div>`;
    }).join("")}</div>`).join("") + `<p class="small">Finishing every assignment of a reserve opens the next one. A licence opens it at once.</p>`;
  }

  // ---------- armoury ----------
  armoury() {
    const p = this.p, t = this.tab.armoury, cap = carryCap(p), w = loadWeight(p);
    const bar = `<div class="small">Loadout weight ${w} / ${cap} kg</div><div class="bar2 ${w > cap ? "over" : ""}"><i style="width:${clamp((w / cap) * 100, 0, 100)}%"></i></div>`;
    this.open(this.head("Armoury", `${rank(p).name} · ${cr(p.money)}`) + bar + this.tabs("armoury", [["weapons", "Weapons"], ["gear", "Equipment"], ["supplies", "Supplies"]]) +
      (t === "weapons" ? this.weaponsHtml() : t === "gear" ? this.gearHtml(false) : this.gearHtml(true)));
    this.bindTabs("armoury", () => this.armoury());
    this.on("[data-buyw]", (b) => { const id = b.dataset.buyw, W = WEAPONS[id]; if (p.money < W.price) return; p.money -= W.price; p.weapons.push(id); if (!p.loadout.weapons.includes(id)) p.loadout.weapons.push(id); this.done(); });
    this.on("[data-eqw]", (b) => { const id = b.dataset.eqw, L = p.loadout.weapons; if (L.includes(id)) { if (L.length > 1) L.splice(L.indexOf(id), 1); } else L.push(id); L.sort((a, c) => Object.keys(WEAPONS).indexOf(a) - Object.keys(WEAPONS).indexOf(c)); this.done(); });
    this.on("[data-buyg]", (b) => {
      const id = b.dataset.buyg, G = GEAR[id];
      if (G.levels) { const lv = p.gear[id] || 0, next = G.levels[lv]; if (!next || p.money < next.price) return; p.money -= next.price; p.gear[id] = lv + 1; }
      else if (G.kind === "use") { if (p.money < G.price) return; p.money -= G.price; p.gear[id] = (p.gear[id] || 0) + 1; if (!p.loadout.gear.includes(id)) p.loadout.gear.push(id); }
      else { if (p.money < G.price) return; p.money -= G.price; p.gear[id] = 1; if (!p.loadout.gear.includes(id)) p.loadout.gear.push(id); }
      this.done();
    });
    this.on("[data-eqg]", (b) => { const id = b.dataset.eqg, L = p.loadout.gear; if (L.includes(id)) L.splice(L.indexOf(id), 1); else L.push(id); this.done(); });
  }
  done() { this.save(); this.g.lodge.showWeapons(this.p.weapons); this.g.updateLodgeHud(); this.armoury(); }
  weaponsHtml() {
    const p = this.p, rk = rank(p).index;
    return `<div class="cards">${Object.entries(WEAPONS).map(([id, W]) => {
      const own = p.weapons.includes(id), eq = p.loadout.weapons.includes(id), lockR = W.rank > rk;
      const stats = W.kind === "camera" ? "Telephoto, zoom 1–3×" : `${W.mag} in the magazine · ${W.reserve} spare · ${W.kind === "dart" ? "darts" : "power " + W.damage}`;
      const btn = own ? `<button data-eqw="${id}" class="${eq ? "on" : ""}">${eq ? "Carried" : "Carry"}</button>` :
        lockR ? `<p class="neg">Needs rank ${RANKS[W.rank].name}</p>` : `<button data-buyw="${id}" ${p.money < W.price ? "disabled" : ""}>Buy ${cr(W.price)}</button>`;
      return `<div class="card ${own || !lockR ? "" : "locked"}"><h3>${W.name}</h3><p class="meta">${stats} · ${W.weight} kg</p><p>${W.text}</p>${btn}</div>`;
    }).join("")}</div>`;
  }
  gearHtml(supplies) {
    const p = this.p;
    return `<div class="cards">${Object.entries(GEAR).filter(([, G]) => (G.kind === "use") === supplies).map(([id, G]) => {
      const lv = p.gear[id] || 0, eq = p.loadout.gear.includes(id);
      let info = "", btn = "";
      if (G.levels) {
        const cur = G.levels[Math.max(0, lv - 1)], next = G.levels[lv];
        info = id === "scanner" ? `Level ${lv}: ${cur.range} m${cur.size ? " · measures size" : ""}` : `Level ${lv}: carries ${cur.cap} kg`;
        btn = next ? `<button data-buyg="${id}" ${p.money < next.price ? "disabled" : ""}>Upgrade to level ${lv + 1} · ${cr(next.price)}</button>` : `<p class="pos">Highest level</p>`;
        if (id === "scanner") btn += `<button data-eqg="${id}" class="${eq ? "on" : ""}">${eq ? "Carried" : "Carry"}</button>`;
      } else if (G.kind === "use") {
        info = `In store: ${lv} · up to 3 per expedition`;
        btn = `<button data-buyg="${id}" ${p.money < G.price ? "disabled" : ""}>Buy one · ${cr(G.price)}</button>` + (lv ? `<button data-eqg="${id}" class="${eq ? "on" : ""}">${eq ? "Carried" : "Carry"}</button>` : "");
      } else if (lv) btn = `<button data-eqg="${id}" class="${eq ? "on" : ""}">${eq ? "Carried" : "Carry"}</button>`;
      else btn = `<button data-buyg="${id}" ${p.money < G.price ? "disabled" : ""}>Buy ${cr(G.price)}</button>`;
      const key = G.key ? ` · ${padActive() ? "button" : "key"} ${keyName(G.key)}` : "";
      return `<div class="card"><h3>${G.name}</h3><p class="meta">${G.weight ? G.weight + " kg" : "—"}${key}${info ? " · " + info : ""}</p><p>${keyText(G.text)}</p>${btn}</div>`;
    }).join("")}</div>`;
  }

  // ---------- trophy hall ----------
  trophies() {
    const p = this.p;
    const rows = p.trophies.slice().reverse().map((t) => `<tr><td class="k">${FAUNA[t.sp].name}${t.free ? ' <span class="small">free hunt</span>' : ""}</td><td>${Math.round(t.size * 100)} % · ${(FAUNA[t.sp].length * t.size).toFixed(1)} m · ${t.zone} · ${t.dist} m</td><td>${new Date(t.date).toLocaleDateString("en-GB")}</td></tr>`).join("");
    const best = {};
    for (const t of p.trophies) if (!best[t.sp] || t.size > best[t.sp].size) best[t.sp] = t;
    const rec = Object.values(best).map((t) => `<tr><td class="k">${FAUNA[t.sp].name}</td><td>${Math.round(t.size * 100)} % · ${(FAUNA[t.sp].length * t.size).toFixed(1)} m</td></tr>`).join("");
    const photos = (p.photos || []).slice().reverse().map((ph) => `<div><img class="photo" src="${ph.img}"><div class="small">${ph.text}</div></div>`).join("");
    this.open(this.head("Trophy Hall", `${p.trophies.length} trophies · the latest six stand on the pedestals as bronzes`) +
      `<h2>Records</h2><table>${rec || '<tr><td>No trophies yet.</td></tr>'}</table>
       <h2>All trophies</h2><table>${rows || '<tr><td>Nothing yet – the hall is waiting.</td></tr>'}</table>
       <h2>Photographs</h2>${photos ? `<div class="thumbs">${photos}</div>` : '<p class="small">Pictures from photo assignments land here.</p>'}`);
  }

  // ---------- archive ----------
  archive() {
    const p = this.p;
    const cards = RESERVE_FAUNA.hellcreek.map(({ sp }) => {
      const c = p.codex[sp], F = FAUNA[sp];
      if (!c) return `<div class="card locked"><h3>Unknown animal</h3><p class="meta">Observe it in the past to open its record.</p></div>`;
      const level = (c.seen ? 1 : 0) + (c.photo ? 1 : 0) + (c.killed || c.sample ? 2 : 0);
      const facts = F.facts.slice(0, level).map((f) => `<p>· ${f}</p>`).join("");
      return `<div class="card"><h3>${F.name}</h3><p class="meta"><i>${F.sci}</i> · ${F.length} m · ${(F.mass / 1000).toFixed(1)} t · ${F.role}</p>${facts}
        <p class="meta">Seen ${c.seen ? "✓" : "–"} · photographed ${c.photo || 0} · taken ${c.killed || 0} · samples ${c.sample || 0}</p>
        ${level < 4 ? `<p class="small">${level < 2 ? "Photograph it" : "Take it or a sample"} to learn more.</p>` : ""}</div>`;
    }).join("");
    const s = p.stats, acc = s.shots ? Math.round((s.hits / s.shots) * 100) : 0;
    this.open(this.head("Archive", "The animals of the past – the records fill as you observe, photograph and hunt") +
      `<div class="cards">${cards}</div><h2>Your record</h2>
       <table><tr><td class="k">Expeditions</td><td>${s.expeditions}</td></tr><tr><td class="k">Shots · hits</td><td>${s.shots} · ${s.hits} (${acc} %)</td></tr>
       <tr><td class="k">Animals taken</td><td>${s.kills}</td></tr><tr><td class="k">Photos · samples</td><td>${s.photos} · ${s.samples}</td></tr>
       <tr><td class="k">Rescued from death</td><td>${s.deaths}</td></tr><tr><td class="k">Time paradox points</td><td>${Object.values(p.paradox).reduce((a, b) => a + b, 0)}</td></tr></table>`);
  }

  // ---------- radio ----------
  radio() {
    const p = this.p, done = doneCount(p, "hellcreek");
    const msgs = RADIO.filter((r) => r.after <= done);
    p.radioSeen = msgs.length; this.save(); this.g.updateLodgeHud();
    this.open(this.head("Radio", "Messages from the agency") + msgs.slice().reverse().map((r) => `<div class="card" style="margin-bottom:8px"><h3>${r.from}</h3><p>${r.text}</p></div>`).join(""), false);
  }

  // ---------- time chamber ----------
  chamber() {
    const g = this.g, p = this.p, plan = g.plan;
    if (!plan) { this.open(this.head("Time Chamber") + `<p>No destination set. Accept an assignment or set up a free hunt at the map table first.</p>`, false); return; }
    const w = loadWeight(p), cap = carryCap(p);
    const L = plan.free && plan.free.sandbox ? null : p.loadout;
    const m = plan.mission && MISSIONS.find((x) => x.id === plan.mission);
    const warn = [];
    if (L && w > cap) warn.push(`Your loadout weighs ${w} kg – the backpack carries ${cap} kg. Leave something in the armoury.`);
    if (m && m.needs && !(L ? L.weapons : []).includes(m.needs)) warn.push(`This assignment needs the ${WEAPONS[m.needs].name}${p.weapons.includes(m.needs) ? " in your loadout" : " – buy it in the armoury"}.`);
    if (m && m.type === "photo" && L && !L.weapons.includes("camera")) warn.push("Take the camera for a photo assignment.");
    const kit = L ? `${L.weapons.map((id) => WEAPONS[id].short).join(" · ")}<br>${L.gear.map((id) => GEAR[id].name + (GEAR[id].kind === "use" ? ` ×${Math.min(p.gear[id] || 0, 3)}` : "")).join(" · ")}` : "Sandbox: every weapon and all equipment";
    this.open(this.head("Time Chamber", `${RESERVES[plan.reserve].name} · ${RESERVES[plan.reserve].age}`) +
      `<h2>${m ? m.title : "Free hunt"}</h2><p>${m ? missionGoal(m) : Object.entries(plan.free.counts).map(([sp, n]) => `${n}× ${FAUNA[sp].name}`).join(" · ")}</p>
       <p class="small">Time window: ${(TIMES.find(([v]) => Math.abs(v - plan.time) < 0.01) || [0, "Morning"])[1]}</p>
       <h2>Kit</h2><p>${kit}</p>${L ? `<div class="small">${w} / ${cap} kg</div>` : ""}
       ${warn.map((x) => `<p class="neg">${x}</p>`).join("")}
       <button class="go" id="jump" ${warn.length ? "disabled" : ""}>STEP INTO THE PAST</button>`, false);
    if (!warn.length) $("jump").onclick = () => g.startExpedition();
  }

  // ---------- menu: settings and the save ----------
  menu(inHunt) {
    const g = this.g, o = g.opts;
    const hunt = inHunt ? `<button class="go" id="mRes">CONTINUE</button>
      <button class="go" id="mAbort">${g.exp && g.exp.opts.free ? "LEAVE THE FREE HUNT" : "EMERGENCY RECALL · 1,000 Cr"}</button>` : `<button class="go" id="mRes">BACK INTO THE LODGE</button>`;
    this.open(`<h1>${inHunt ? "PAUSED" : "DEEP TIME HUNTER"}</h1><div class="sub">${inHunt && g.exp ? (g.exp.mission ? g.exp.mission.title + " · " + missionGoal(g.exp.mission) : "Free hunt") : AGENCY}</div>${hunt}
      <h2>Graphics</h2><div class="row">${["Low", "Medium", "High"].map((l, q) => `<button data-q="${q}" class="${o.quality === q ? "on" : ""}">${l}</button>`).join("")}<span class="small">&nbsp;lowers itself when the game runs too slowly</span></div>
      <h2>Resolution</h2><div class="row">${["auto", "0.5", "0.67", "0.85", "1"].map((v) => `<button data-res="${v}" class="${String(o.res) === v ? "on" : ""}">${v === "auto" ? "Auto" : Math.round(v * 100) + " %"}</button>`).join("")}${[30, 45, 60].map((t) => `<button data-target="${t}" class="${o.target === t ? "on" : ""}">${t} fps</button>`).join("")}</div>
      ${g.canFull() ? `<h2>Screen</h2><div class="row"><button id="mFull" class="${g.isFull() ? "on" : ""}">Fullscreen</button><span class="small">&nbsp;also Alt + Enter</span></div>` : ""}
      <div class="row"><button id="volDown">Volume –</button><button id="volUp">Volume +</button><button id="musDown">Music –</button><button id="musUp">Music +</button><button id="sensDown">Mouse –</button><button id="sensUp">Mouse +</button><span class="small" id="optTxt"></span></div>
      <h2>Gamepad</h2><div class="row"><button id="stDown">Stick –</button><button id="stUp">Stick +</button><button id="stInv" class="${o.invY ? "on" : ""}">Invert up and down</button><button id="stRum" class="${o.rumble ? "on" : ""}">Rumble</button><span class="small" id="padTxt"></span></div>
      ${inHunt ? "" : `<h2>Save</h2><div class="row"><button id="mExp">Export save file</button><button id="mImp">Import save file</button><button id="mNew">Start a new career</button></div><p class="small">Progress is saved in this browser automatically.</p>`}
      <h2>Controls</h2><table>
      <tr><td class="k">Mouse</td><td>look · left fires · right aims (camera: zooms with the wheel)</td></tr>
      <tr><td class="k">W A S D · Shift · C</td><td>walk · run · crouch</td></tr>
      <tr><td class="k">1–4 · wheel · R</td><td>weapons · reload</td></tr>
      <tr><td class="k">B (hold)</td><td>binoculars with range finder</td></tr>
      <tr><td class="k">E</td><td>use: time anchor, take a sample, lodge stations</td></tr>
      <tr><td class="k">T · G · X · H · Z</td><td>call · tree stand · flare · medical kit · anchor beacon</td></tr>
      <tr><td class="k">M · F · Esc</td><td>map · frames per second · menu</td></tr>
      <tr><td class="k">Alt + Enter</td><td>fullscreen on and off</td></tr></table>
      <h2>Controls on a gamepad</h2><table>
      ${[["Left stick", `walk · click ${btn("L3")}: run`], ["Right stick", "look"], [`${btn("LT")} · ${btn("RT")}`, "aim (hold) · fire, take a picture"], [`${btn("LB")} (hold)`, "binoculars with range finder"], [`${btn("RB")} · ${btn("X")}`, "next weapon · reload"],
        [btn("A"), "use: time anchor, take a sample (hold), lodge stations"], [`${btn("B")} · ${btn("Y")}`, "crouch on and off · animal call"], ["D-pad ↑ ↓", "medical kit · anchor beacon (camera raised: zoom)"], ["D-pad ← →", "tree stand · flare"],
        [`${btn("BACK")} · ${btn("START")}`, "map · menu"]].map(([k, t]) => `<tr><td class="k">${k}</td><td>${t}</td></tr>`).join("")}</table>`, false);
    const upd = () => { $("optTxt").textContent = `Volume ${Math.round(o.vol * 10)} · Music ${Math.round(o.music * 10)} · Mouse ${Math.round(o.sens * 10000) / 10}`; $("padTxt").textContent = `Stick ${Math.round(o.stick * 10)}`; g.saveOpts(); };
    upd();
    this.on("[data-q]", (b) => { o.quality = +b.dataset.q; g.world.setQuality(o.quality); g.resize(); upd(); this.menu(inHunt); });
    this.on("[data-res]", (b) => { o.res = b.dataset.res === "auto" ? "auto" : +b.dataset.res; g.resAuto = null; g.applyRes(); upd(); this.menu(inHunt); });
    this.on("[data-target]", (b) => { o.target = +b.dataset.target; upd(); this.menu(inHunt); });
    $("volDown").onclick = () => { o.vol = clamp(o.vol - 0.1, 0, 1); g.audio.setVolume(o.vol); upd(); };
    $("volUp").onclick = () => { o.vol = clamp(o.vol + 0.1, 0, 1); g.audio.setVolume(o.vol); upd(); };
    $("musDown").onclick = () => { o.music = clamp(o.music - 0.1, 0, 1); g.audio.musicVol = o.music; upd(); };
    $("musUp").onclick = () => { o.music = clamp(o.music + 0.1, 0, 1); g.audio.musicVol = o.music; upd(); };
    $("sensDown").onclick = () => { o.sens = clamp(o.sens - 0.0003, 0.0006, 0.006); upd(); };
    $("sensUp").onclick = () => { o.sens = clamp(o.sens + 0.0003, 0.0006, 0.006); upd(); };
    $("stDown").onclick = () => { o.stick = clamp(o.stick - 0.1, 0.3, 2.5); upd(); };
    $("stUp").onclick = () => { o.stick = clamp(o.stick + 0.1, 0.3, 2.5); upd(); };
    $("stInv").onclick = (e) => { o.invY = !o.invY; e.target.classList.toggle("on", o.invY); upd(); };
    $("stRum").onclick = (e) => { o.rumble = !o.rumble; e.target.classList.toggle("on", o.rumble); upd(); g.pad.rumble(0.8, 0.5, 200); };
    if ($("mFull")) $("mFull").onclick = () => g.toggleFull();
    $("mRes").onclick = () => g.closePanel();
    if (inHunt) $("mAbort").onclick = () => g.endExpedition("abort");
    else {
      $("mExp").onclick = () => exportProfile(this.p);
      $("mImp").onclick = () => { if (padActive()) { $("padTxt").textContent = "Choosing a file needs a click with the mouse"; $("padTxt").scrollIntoView({ block: "nearest" }); return; } const f = $("importFile"); f.value = ""; f.onchange = () => f.files[0] && importProfile(f.files[0]).then((p) => { g.setProfile(p); this.menu(false); }).catch((e) => alert(e.message)); f.click(); };
      $("mNew").onclick = () => this.newCareer();
    }
  }

  newCareer() {
    this.open(`<h1>NEW CAREER</h1><p>Start a new career? Your progress in this browser is replaced.</p><button class="go" id="mNo">KEEP MY CAREER</button><button class="go" id="mYes">START ANEW</button>`, false);
    $("mNo").onclick = () => this.menu(false);
    $("mYes").onclick = () => { this.g.setProfile(newProfile()); this.menu(false); };
  }

  // ---------- results ----------
  results(r) {
    const lines = r.lines.map(([t, v]) => `<tr><td class="k">${t}</td><td style="text-align:right">${v >= 0 ? `<span class="pos">+${Math.round(v).toLocaleString("en-US")}</span>` : `<span class="neg">${Math.round(v).toLocaleString("en-US")}</span>`} Cr</td></tr>`).join("");
    const kills = r.kills.map((k) => `<tr><td class="k">${FAUNA[k.sp].name}</td><td>${Math.round(k.size * 100)} % · ${k.zone} · ${k.dist} m${k.mission ? " · contract" : ""}</td></tr>`).join("");
    this.open(`<h1>${r.title}</h1><div class="sub">${r.sub}</div>
      ${r.stars != null ? `<div style="text-align:center;font-size:44px">${starsHtml(r.stars)}</div><p class="small" style="text-align:center">${r.starText}</p>` : ""}
      ${r.photo ? `<img class="photo" src="${r.photo}">` : ""}
      ${kills ? `<h2>Animals</h2><table>${kills}</table>` : ""}
      ${r.notes.length ? `<h2>News</h2>${r.notes.map((n) => `<p>${n}</p>`).join("")}` : ""}
      ${lines ? `<h2>Account</h2><table>${lines}<tr><td class="k">Balance</td><td style="text-align:right">${cr(this.p.money)}</td></tr></table>` : ""}
      <button class="go" id="back">BACK TO THE LODGE</button>`, false);
    $("back").onclick = () => this.g.enterLodge();
  }
}
