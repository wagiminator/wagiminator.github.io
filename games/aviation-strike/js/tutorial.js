/* Aviation Strike: the coach of the tutorial. Each tip waits until you have tried it (or you skip it).
   Like in Aviation General the battle goes on while you read; Space pauses it. */
"use strict";

(function (AS) {
  const { U, D, G, Input: I } = AS;
  const A = AS.Audio;
  const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const own = (type) => G.S.units.filter((u) => u.alive && u.side === G.S.player && u.type === type);

  const STEPS = [
    { title: "Welcome", text: "Operation Brückenkopf: take the four villages and the hill across the river. The battle runs in real time – press Space to pause whenever you want to think or give orders. Click Next when you are ready.", next: true },
    { title: "Look around", text: "Scroll with the arrow keys, by moving the mouse to the edge of the screen, or by dragging with the right or middle mouse button (on a touch screen: one finger). The wheel zooms (two fingers). The minimap at the bottom right moves the camera, too. In the 3D view Q and E (or the middle mouse button) turn the camera, and C puts it right behind the selected unit.", done: (P) => (P.flags.cam || 0) > 150 },
    { title: "Select", text: "Click a Leopard 2A8 tank on the road in the north-west to select it. The card at the bottom left shows its condition, weapons and experience.", done: (P) => P.flags.sel_leo2a8, focus: () => { const l = own("leo2a8")[0]; return l && [l.x, l.y]; } },
    { title: "Move a group", text: "Drag a box around several units with the left mouse button, then right-click a place to move them there (touch: switch on Box, drag, then tap the place). Ctrl+1…9 stores a group, 1…9 calls it back.", done: (P) => P.flags.groupMove, reset: ["groupMove"] },
    { title: "Go and No Go", text: "Press G (or the Go button) to see where the selected unit can drive: green is Go, yellow Slow Go, red No Go. Tracked vehicles cannot drive through forests except on roads, wheeled vehicles stay out of the marsh, and only infantry and the amphibious BMP-3 cross the river without a bridge or the ford.", done: (P) => P.flags.ov_go },
    { title: "Scout", text: "Enemies in villages and forests are only seen from close by or when they fire. Send a Fennek ahead – it sees almost twice as far as a tank and moves under cover, so the enemy notices it only at half the usual distance. V shows sight and weapon ranges of the selected units. Red crosses mark where an enemy was last seen.", done: (P) => G.S.spot[G.S.player].size > 0 || P.flags.spottedAny },
    { title: "Attack", text: "Select units and right-click a spotted enemy to attack it. Press A and then click a place for an attack-move: the units stop and fight whatever they meet on the way.", done: (P) => P.flags.attack || P.flags.amove },
    { title: "Take Ostwalde", text: "Ostwalde on this side of the river is held by a small outpost. An objective changes hands when your ground troops stand in its circle and no enemy is left in it. Take Ostwalde.", done: () => G.S.objectives[0].side === G.S.player, focus: () => [700, 400] },
    { title: "Artillery", text: "Select a PzH 2000 or the MARS II and right-click an enemy that your units can see: it fires as long as someone keeps the target in sight; the MARS fires salvos of three guided rockets. Every shot is picked up by counter-battery radar – the firing position is visible to the enemy for 15 seconds, and the enemy's guns are shown to you in the same way. Artillery waits for your orders; X lets it fire at will.", done: (P) => P.flags.artyFire, reset: ["artyFire"] },
    { title: "Attack helicopters", text: "Select a Tiger or an LKH and right-click a place to fly there. They fly low, hidden behind trees and ridges, and pop up over the trees to fire. In low-level flight the enemy air defence picks them up only at about two thirds of its normal reach. The LKH fires Spike ER2 at anything your units spot within its reach (V shows it), without seeing the target itself. Get a helicopter to fire.", done: (P) => P.flags.heliFire, reset: ["heliFire"] },
    { title: "Air defence", text: "Press T to show the reach of the enemy air defence you know about (Pantsir, Tor-M2, Verba); the dashed inner circle is its reach against helicopters in low-level flight. Stay out of it, fly low behind cover, or knock it out first – with artillery, tanks or the attack UAVs.", done: (P) => P.flags.ov_aa },
    { title: "The FARP", text: "Helicopters use fuel all the time and carry only a few missiles. Press R (To FARP) to send them back to the FARP: they land on a pad and are refuelled and rearmed. They also go back by themselves when fuel runs low. On the ground they are easy prey for artillery.", done: (P) => P.flags.serviced, reset: ["serviced"] },
    { title: "Move the FARP", text: "Keep the FARP close behind the front. Select it and press P to pack up (30 s), right-click to drive it closer to the river, then press P again to set it up (45 s, open ground only). While it is packed up, it cannot serve the helicopters.", done: (P) => P.flags.farpMoved },
    { title: "Air assault", text: "Select a squad of Panzergrenadiere and right-click an NH90 to board it. Then select the NH90, press U and click a landing zone on open ground. It lands, the troops get out, and it flies back to the FARP. Avoid landing next to the enemy.", done: (P) => P.flags.unload, reset: ["unload"] },
    { title: "Paratroopers", text: "Beside the minimap, click Paras and then a drop zone. An A400M flies in from the west and drops two squads of Fallschirmjäger; the wind scatters them a little. Air defence along the way can shoot the aircraft down – choose the route with care. Once per battle.", done: (P) => P.flags.paradrop },
    { title: "Attack UAVs", text: "Beside the minimap, click Attack UAV and then a spotted enemy. Ten one-way drones fly in from the west; air defence shoots some down, the rest strike the target. A new flight is ready two minutes later. The Recon UAV circles over an area and shows what is there.", done: (P) => P.flags.uavStrike },
    { title: "Win the battle", text: "Now take Furtbach at the ford, Hill 312 and Kreuzfeld before the time runs out. Units that survive gain experience (★) and keep it in the campaigns. Good luck! (F1 shows or hides these tips.)", last: true },
  ];

  const C = (AS.Coach = { i: 0, hidden: false });
  C.start = function (P) {
    C.P = P; C.i = 0; C.hidden = !!AS.Store.get("coachOff", false) && false; C.flash = 1;
    const f = own("farpDE")[0]; C.farp0 = f ? [f.x, f.y] : [0, 0];
  };
  C.toggle = () => { C.hidden = !C.hidden; A.sfx("click"); };
  C.update = function (P, events) {
    const S = G.S;
    for (const e of events) {
      if (e.type === "fire") { const u = G.byId(e.id); if (u && u.side === S.player) { if (e.heli) P.flags.heliFire = true; if (e.ind) P.flags.artyFire = true; } }
      else if (e.type === "serviced") { const u = G.byId(e.id); if (u && u.side === S.player && u.t.heli) P.flags.serviced = true; }
      else if (e.type === "farpDeployed") { const u = G.byId(e.id); if (u && u.side === S.player && Math.hypot(e.x - C.farp0[0], e.y - C.farp0[1]) > 250) P.flags.farpMoved = true; }
      else if (e.type === "unload") { const u = G.byId(e.id); if (u && u.side === S.player) P.flags.unload = true; }
      else if (e.type === "paradrop") P.flags.paradrop = true;
      else if (e.type === "uavStrike") P.flags.uavStrike = true;
      else if (e.type === "spotted" && e.side === S.player) P.flags.spottedAny = true;
    }
    const st = STEPS[C.i];
    if (st && st.done && st.done(P)) C.advance();
    if (C.flash > 0) C.flash -= 1 / 60;
  };
  C.advance = function () {
    C.i = Math.min(STEPS.length - 1, C.i + 1);
    const st = STEPS[C.i];
    if (st.reset) for (const k of st.reset) C.P.flags[k] = false;
    C.flash = 1;
    A.sfx("flag");
    // later tips are often met already: skip those at once
    if (st.done && st.done(C.P)) C.advance();
  };
  const rect = () => ({ x: 10, y: 56, w: 400, h: C.h || 150 });
  C.over = (x, y) => !C.hidden && inRect(x, y, rect());
  C.buttons = function () {
    if (C.hidden) return [];
    const r = rect(), st = STEPS[C.i], list = [];
    if (!st.last) list.push({ label: st.next ? "Next" : "Skip tip", on: () => { C.advance(); }, x: r.x + r.w - 96, y: r.y + r.h - 34, w: 86, h: 26, size: 14 });
    list.push({ label: "Hide", on: () => C.toggle(), x: r.x + r.w - (st.last ? 96 : 188), y: r.y + r.h - 34, w: 86, h: 26, size: 14 });
    const f = st.focus && st.focus();
    if (f) list.push({ label: "Show", on: () => C.P.focus(f[0], f[1]), x: r.x + 10, y: r.y + r.h - 34, w: 70, h: 26, size: 14 });
    return list;
  };
  C.draw = function (c) {
    if (C.hidden) { D.text(c, "F1: tips", 12, 62, 13, "#9aa6b0", "left", 600); return; }
    const r = rect(), st = STEPS[C.i];
    // measure the text first
    c.font = `600 15px ${D.FONT}`;
    const yEnd = D.wrap(c, st.text, -9999, 0, r.w - 24, 15, "rgba(0,0,0,0)", 1.32);
    C.h = Math.max(120, yEnd + 84);
    D.panel(c, r.x, r.y, r.w, C.h, 0.88);
    if (C.flash > 0) { c.strokeStyle = `rgba(255,211,106,${C.flash})`; c.lineWidth = 3; c.strokeRect(r.x + 1, r.y + 1, r.w - 2, C.h - 2); }
    D.text(c, "TUTORIAL " + (C.i + 1) + "/" + STEPS.length + " · " + st.title.toUpperCase(), r.x + 12, r.y + 18, 14, "#ffd36a", "left", 900);
    D.wrap(c, st.text, r.x + 12, r.y + 44, r.w - 24, 15, "#e8edf2", 1.32);
  };
})(window.AS);
