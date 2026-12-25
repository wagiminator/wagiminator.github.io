/* DINO HAVEN: the almanac – a page with a painting, real data and facts for every species */
"use strict";

(function (XA) {
  const A = XA.Audio, I = XA.Input, UI = XA.UI, Sim = XA.Sim, R = XA.R, U = XA.U;
  const { txt, bodyText, wrap, inRect } = UI, States = XA.States, W = 1280;
  const GOLD = "#f2c14e", SOFT = "#dfe8d4";
  // metres: a typical length, for the size comparison
  const DATA = (XA.ALMANAC = {
    galli: { latin: "Gallimimus bullatus", meaning: "chicken mimic", period: "Late Cretaceous", age: "about 70 million years ago", length: "6 m", weight: "450 kg", food: "plants, seeds, small animals", found: "Mongolia", named: "Osmólska, Roniewicz and Barsbold, 1972", metres: 6, text: "Gallimimus is the largest well-known ostrich dinosaur. It had a small head on a long neck, big eyes at the sides, a toothless beak and very long shins – the build of a sprinter. It lived on river plains in what is now the Gobi Desert. Several young and adult animals are known, so we can follow how the short snout of a chick grew into a long beak.", fact: "Its relative Ornithomimus was found with traces of feathers and wing-like arms. Gallimimus probably wore plumage too, although it could never fly." },
    trike: { latin: "Triceratops horridus", meaning: "three-horned face", period: "Late Cretaceous", age: "68 to 66 million years ago", length: "8 to 9 m", weight: "6 to 9 t", food: "plants", found: "western North America", named: "Marsh, 1889", metres: 8.5, text: "Triceratops was one of the last large dinosaurs before the great extinction. Its skull with the bony frill could grow to about 2.5 metres, one of the largest skulls of any land animal. The brow horns were up to a metre long. Behind the beak sat batteries of up to 800 teeth, which were replaced again and again and cut tough plants like shears.", fact: "Healed wounds in the frills match the horns of other Triceratops: the bulls fought each other. Bite marks show that T. rex was after them as well." },
    stego: { latin: "Stegosaurus stenops", meaning: "roof lizard", period: "Late Jurassic", age: "155 to 145 million years ago", length: "6.5 to 7 m", weight: "3.5 to 5 t", food: "ferns, mosses, low plants", found: "western USA, Portugal", named: "Marsh, 1877", metres: 6.8, text: "Two rows of large bony plates stood along the back of Stegosaurus, not side by side but alternating. They were full of blood vessels and probably served for display and to balance body heat. The head was carried low, close to the ground plants it ate. The four tail spikes were a real weapon: an Allosaurus bone with a matching hole has been found.", fact: "Its brain weighed only about 80 grams, in an animal as heavy as an elephant. The idea of a second brain in the hip is a legend." },
    iguano: { latin: "Iguanodon bernissartensis", meaning: "iguana tooth", period: "Early Cretaceous", age: "126 to 122 million years ago", length: "9 to 11 m", weight: "4 to 5 t", food: "plants", found: "Belgium, England, Germany, Spain", named: "Mantell, 1825", metres: 10, text: "Iguanodon walked mostly on all fours but could also move on its hind legs. Its hand was a pocket knife: three strong middle fingers to walk on, a flexible little finger to grasp plants, and a thumb that ended in a cone-shaped spike, perhaps a weapon at close quarters. It was the second dinosaur ever to get a scientific name, after Megalosaurus.", fact: "In 1878 miners in Bernissart in Belgium struck about 30 skeletons 322 metres below ground. In the first reconstructions the thumb spike had been put on the nose." },
    parasaur: { latin: "Parasaurolophus walkeri", meaning: "near crested lizard", period: "Late Cretaceous", age: "77 to 73 million years ago", length: "9 to 9.5 m", weight: "2.5 to 5 t", food: "leaves, twigs, needles", found: "Canada, USA", named: "Parks, 1922", metres: 9.2, text: "The crest of this duck-billed dinosaur was up to a metre long and hollow. The air passages ran from the nostrils to its tip and back again. Models show that it worked like a wind instrument and gave deep tones that carried far through the forest. The crests of young animals were short and round and grew with age, so every age had its own voice.", fact: "In the 1990s researchers scanned a skull and let a computer play its call. It sounds a little like a trombone." },
    ankylo: { latin: "Ankylosaurus magniventris", meaning: "fused lizard", period: "Late Cretaceous", age: "68 to 66 million years ago", length: "6 to 8 m", weight: "5 to 8 t", food: "low plants", found: "western North America", named: "Brown, 1908", metres: 7, text: "Ankylosaurus was wide, low and armoured from the head to the tail. Bony plates of all sizes lay in its skin, and even the eyelids of close relatives were armoured. The last tail vertebrae had grown into a stiff handle that carried a heavy club of bone. It lived at the same time and in the same places as Tyrannosaurus.", fact: "Calculations for ankylosaurs show that a large tail club could hit hard enough to break bones. Only a single club of Ankylosaurus itself is known." },
    pachy: { latin: "Pachycephalosaurus wyomingensis", meaning: "thick-headed lizard", period: "Late Cretaceous", age: "70 to 66 million years ago", length: "4.5 m", weight: "400 to 450 kg", food: "leaves, seeds, fruit", found: "western North America", named: "Gilmore, 1931 – Brown and Schlaikjer, 1943", metres: 4.5, text: "The skull roof of Pachycephalosaurus was a dome of solid bone, more than 20 centimetres thick and framed by knobs and spikes. Many researchers think that rivals rammed each other with it, perhaps against the flanks; injuries in many domes support this. The rest of the body is poorly known, because usually only the thick skull roofs survived.", fact: "The spiky, flat-headed “Dracorex” and “Stygimoloch” may simply be young Pachycephalosaurus whose domes had not grown yet." },
    dilo: { latin: "Dilophosaurus wetherilli", meaning: "two-crested lizard", period: "Early Jurassic", age: "about 183 million years ago", length: "6 to 7 m", weight: "400 kg", food: "meat", found: "Arizona, USA", named: "Welles, 1954", metres: 6.5, text: "Dilophosaurus was the largest land animal known from North America in its time. Two thin crests of bone rose from its snout; they were too delicate for fighting and probably a signal to other members of its kind. The jaws were stronger than people long believed, so it could hunt large plant eaters.", fact: "The neck frill and the spitting of poison are inventions of the cinema. No fossil shows any sign of them, and the real animal was far larger than the one in the film." },
    raptor: { latin: "Velociraptor mongoliensis", meaning: "swift thief", period: "Late Cretaceous", age: "75 to 71 million years ago", length: "1.5 to 2 m", weight: "15 to 20 kg", food: "meat", found: "Mongolia, China", named: "Osborn, 1924", metres: 1.9, text: "The real Velociraptor was about as heavy as a turkey cock and covered in feathers: one forearm still shows the knobs where the quills were anchored. On each foot it held a sickle-shaped claw off the ground, probably to pin down prey while it bit. The stiff tail kept its balance in fast turns.", fact: "In 1971 two animals were found that had died in a fight: the claw of a Velociraptor sits at the neck of a Protoceratops, which has the arm of its attacker in its beak." },
    carno: { latin: "Carnotaurus sastrei", meaning: "meat-eating bull", period: "Late Cretaceous", age: "72 to 69 million years ago", length: "7.5 to 8 m", weight: "1.5 to 2 t", food: "meat", found: "Argentina", named: "Bonaparte, 1985", metres: 7.8, text: "Two thick horns above the eyes make Carnotaurus unmistakable. Its skull was short and deep, its arms even smaller than those of T. rex, with almost no forearm at all. Huge muscles pulled the thighs back from the tail, so it was probably one of the fastest of the large predators, but not good at tight turns.", fact: "Large pieces of its skin left prints in the rock: small scales with rows of bigger bumps in between, and no trace of feathers." },
    mosch: { latin: "Moschops capensis", meaning: "calf face", period: "Middle Permian", age: "265 to 260 million years ago", length: "2.5 to 2.7 m", weight: "about 130 to 330 kg", food: "tough plants", found: "South Africa", named: "Broom, 1911", metres: 2.6, text: "Moschops was not a dinosaur. It belonged to the therapsids, the large group from which the mammals arose later, and it lived more than 20 million years before the first dinosaurs. Its barrel-shaped body sat on sprawling front legs. The skull roof was up to about ten centimetres thick, and scans show a brain well protected against blows: rivals probably pushed and butted each other.", fact: "Its weight is still debated: older books speak of a ton or more, newer calculations of only a few hundred kilograms." },
    dimetro: { latin: "Dimetrodon limbatus", meaning: "two measures of teeth", period: "Early Permian", age: "295 to 272 million years ago", length: "1.7 to 4.6 m", weight: "30 to 250 kg", food: "fish, amphibians, reptiles", found: "USA, Germany", named: "Cope, 1878", metres: 3.3, text: "Dimetrodon looks like a dinosaur, but it died out some 30 million years before the first one and is more closely related to us than to any reptile. The sail was held up by long spines of the vertebrae. It was probably for show; whether it also helped to warm the body is debated. Large and small teeth in the same jaw gave the animal its name.", fact: "A small species from Germany, Dimetrodon teutonis, weighed only about 14 kilograms." },
    scuto: { latin: "Scutosaurus karpinskii", meaning: "shield lizard", period: "Late Permian", age: "about 254 to 252 million years ago", length: "2.5 to 3 m", weight: "1.2 t", food: "plants", found: "northern Russia", named: "Amalitsky, 1922", metres: 2.8, text: "Scutosaurus was a pareiasaur, a heavy plant eater from the reptile line and one of the first animals to weigh more than a ton. The legs stood almost straight under the body like pillars. Bony plates lay scattered in its skin, and knobbly bones stuck out from its cheeks. In its huge belly tough plants were digested slowly.", fact: "It shared its home at the Northern Dvina with the sabre-toothed Inostrancevia. Both groups vanished in the greatest mass extinction of all time." },
    estem: { latin: "Estemmenosuchus uralensis", meaning: "crowned crocodile", period: "Middle Permian", age: "about 267 million years ago", length: "3 to 4.5 m", weight: "as heavy as a bull", food: "mostly plants", found: "Perm region, Russia", named: "Tchudinov, 1960", metres: 3.6, text: "Despite its name Estemmenosuchus was neither a crocodile nor a dinosaur but an early therapsid, a distant cousin of the mammals. Bony horns grew upwards from its skull and sideways from its cheeks, a little like the antlers of a moose. They were probably meant to impress others of its kind. Many skeletons lay together in the deposits of ancient floods.", fact: "Traces of its skin were preserved: smooth, without scales and with structures that look like glands." },
    gorgo: { latin: "Inostrancevia alexandri", meaning: "gorgon face – the name of the group", period: "Late Permian", age: "about 254 to 252 million years ago", length: "3 to 3.5 m", weight: "about 300 kg", food: "meat", found: "Russia, South Africa", named: "Amalitsky, 1922", metres: 3.2, text: "Gorgonopsids were the first sabre-toothed hunters on Earth, more than 200 million years before the sabre-toothed cats. Our picture shows Inostrancevia, the largest of them. Its canines grew up to 15 centimetres long, and it could open its jaws extremely wide. Like Moschops it belonged to the line that later led to the mammals.", fact: "In 2023 Inostrancevia was reported from South Africa too, some 11,000 kilometres from its Russian home. There it was the top predator for a short time, before the end of the Permian." },
    brachio: { latin: "Brachiosaurus altithorax", meaning: "arm lizard", period: "Late Jurassic", age: "154 to 150 million years ago", length: "18 to 22 m", weight: "28 to 58 t", food: "treetops of conifers, ginkgos", found: "western USA", named: "Riggs, 1903", metres: 20, text: "Unlike in most long-necked dinosaurs the front legs of Brachiosaurus were longer than the hind legs, so its back sloped like that of a giraffe. It could browse nine metres above the ground and more. Air sacs in the vertebrae kept the long neck light. An adult hardly had to fear any predator.", fact: "The famous giant skeleton in Berlin, more than 13 metres tall, was long called Brachiosaurus. Today it has a name of its own: Giraffatitan, from Tanzania." },
    diplo: { latin: "Diplodocus carnegii", meaning: "double beam", period: "Late Jurassic", age: "154 to 152 million years ago", length: "24 to 26 m, some over 29 m", weight: "12 to 15 t", food: "ferns, leaves, needles", found: "western USA", named: "Marsh, 1878", metres: 25, text: "Diplodocus was enormously long but surprisingly light. Its tail alone had about 80 vertebrae and ran out as thin as a whip. The peg-shaped teeth sat only at the front of the mouth: it stripped leaves from twigs like a rake. The teeth wore down quickly, and a new one was ready about every month. Skin prints show a row of narrow spines along the back.", fact: "The industrialist Andrew Carnegie gave plaster casts of his skeleton “Dippy” to museums from London to La Plata in Argentina. So Diplodocus became the first dinosaur star." },
    amarga: { latin: "Amargasaurus cazaui", meaning: "lizard from La Amarga", period: "Early Cretaceous", age: "129 to 122 million years ago", length: "9 to 13 m", weight: "2.5 to 4 t", food: "plants", found: "Argentina", named: "Salgado and Bonaparte, 1991", metres: 10, text: "Amargasaurus was a small, short-necked member of the long-necked dinosaurs. What makes it special are two rows of spines on the neck, up to about 60 centimetres long. Were they covered with horn like the horns of an antelope, or did they carry a double sail of skin? Newer studies of the bone speak more for skin between the spines.", fact: "Only a single skeleton is known, but it is nearly complete. It was found in 1984 on the same expedition that discovered Carnotaurus." },
    spino: { latin: "Spinosaurus aegyptiacus", meaning: "spine lizard", period: "Late Cretaceous", age: "100 to 94 million years ago", length: "14 m", weight: "7.4 t", food: "fish and other prey", found: "Egypt, Morocco", named: "Stromer, 1915", metres: 14, text: "Spinosaurus is the longest predatory dinosaur we know. Its long, narrow snout with cone-shaped teeth was made for catching slippery fish. The spines of its sail were up to 1.65 metres long, the hind legs rather short, and the tail was tall and flat like a paddle. Whether it really swam after its prey or hunted from the shore like a giant heron is still debated.", fact: "The first skeleton was destroyed in 1944 when bombs hit the museum in Munich. For decades only drawings and photographs of it were left." },
    deino: { latin: "Deinocheirus mirificus", meaning: "horrible hand", period: "Late Cretaceous", age: "about 70 million years ago", length: "11 m", weight: "6.4 t", food: "water plants, fish", found: "Mongolia", named: "Osmólska and Roniewicz, 1970", metres: 11, text: "For almost 50 years only two arms of this animal were known, 2.4 metres long and with big claws. People imagined a monstrous hunter. New skeletons solved the riddle in 2014: Deinocheirus was a gigantic, slow ostrich dinosaur with a broad duck bill, a hump on its back and wide feet that did not sink into mud. It fed at rivers and lakes.", fact: "In its belly lay more than 1,400 stones, which ground its food, and the remains of fish. The last tail bones were fused, so it probably had a fan of feathers there." },
    allo: { latin: "Allosaurus fragilis", meaning: "different lizard", period: "Late Jurassic", age: "155 to 145 million years ago", length: "8.5 to 9.7 m", weight: "1.7 to 2.7 t", food: "meat", found: "western USA, Portugal", named: "Marsh, 1877", metres: 9, text: "Allosaurus was the most common large predator of its time. Its bite was not especially strong, but the skull withstood great forces from above, and the jaws opened wide. So it may have struck with its upper jaw like with a hatchet and torn out pieces of flesh with the muscles of its neck. Three claws on each hand held on to the prey.", fact: "One quarry in Utah yielded the bones of more than 40 of them. “Big Al”, a nearly grown animal, had 19 broken or infected bones." },
    rex: { latin: "Tyrannosaurus rex", meaning: "tyrant lizard king", period: "Late Cretaceous", age: "68 to 66 million years ago", length: "12 to 13 m", weight: "8 to 9 t", food: "meat", found: "western North America", named: "Osborn, 1905", metres: 12.4, text: "Tyrannosaurus had the strongest bite of all known land animals. Its teeth, up to 20 centimetres long in the jaw, did not just cut but crushed bones: they have been found in its fossil droppings. Its sense of smell was excellent, and its eyes looked forward like those of an eagle. The arms were short but very muscular.", fact: "It grew up fast: in its teens a T. rex put on about two kilograms a day. Young animals were slim, long-legged and probably hunted other prey than their parents." },
    theri: { latin: "Therizinosaurus cheloniformis", meaning: "scythe lizard", period: "Late Cretaceous", age: "about 70 million years ago", length: "9 to 10 m", weight: "3 to 5 t", food: "plants", found: "Mongolia", named: "Maleev, 1954", metres: 9.5, text: "The claws of Therizinosaurus are the longest of any known animal: more than 50 centimetres of bone, and longer still with their horn sheath. It probably pulled down branches with them, for it was a plant eater, although it came from the line of the predatory dinosaurs. Only its arms, claws and feet have been found; the rest is known from its relatives.", fact: "The first claws were thought to belong to a giant turtle. That is why the species is called cheloniformis, “turtle-shaped”." },
    giga: { latin: "Giganotosaurus carolinii", meaning: "giant southern lizard", period: "Cretaceous", age: "about 111 to 106 million years ago", length: "12 to 13 m", weight: "6 to 8 t", food: "meat", found: "Argentina", named: "Coria and Salgado, 1995", metres: 12.7, text: "Giganotosaurus was about as long as Tyrannosaurus, but built differently: its skull was long and narrow, its teeth thin and sharp like knives. It did not crush bones but cut deep wounds. It lived in Patagonia, where long-necked dinosaurs were common. The two giants never met: T. rex came about 40 million years later and on another continent.", fact: "Its bones were found in 1993 by Rubén Carolini, a car mechanic who hunted fossils in his spare time. For a long time the rocks were thought to be younger, about 98 million years old." },
  });
  const KEYS = Object.keys(Sim.SPECIES);

  /* ---------- the paintings are loaded when they are needed ---------- */
  const pics = {};
  function pic(k) {
    if (!pics[k]) { const im = new Image(); im.onload = () => { im.ok = true; }; im.src = `assets/almanac/${k}.webp`; pics[k] = im; }
    return pics[k];
  }

  const LX = 20, LY = 62, LW = 250, RH = 25.5, PX = 284, PY = 62, PW = 976, PH = 620;
  const BACK = { x: 170, y: 18, w: 100, h: 32 };
  States.almanac = {
    t: 0, sel: 0, back: "title", run: false,
    // arg: back (state), sp (species to open), run (the park goes on afterwards)
    enter(arg) {
      this.t = 0; this.back = (arg && arg.back) || "title"; this.run = !!(arg && arg.run);
      if (arg && arg.sp) this.sel = KEYS.indexOf(arg.sp);
      this.near(); XA.Main.setCursor(true);
    },
    near() { for (const d of [0, 1, KEYS.length - 1]) pic(KEYS[(this.sel + d) % KEYS.length]); },
    go(n) { const k = (n + KEYS.length) % KEYS.length; if (k !== this.sel) { this.sel = k; A.sfx("menuMove"); this.near(); } },
    leave() { A.sfx("menuBack"); if (this.back === "play") UI.go("play", { resume: true, run: this.run }); else UI.go(this.back); },
    input() {
      const m = I.mouse;
      if (this.t > 0.15 && (I.hit("back") || (m.clicked && inRect(m, BACK.x, BACK.y, BACK.w, BACK.h)))) { this.leave(); return; }
      if (I.hit("up") || I.hit("left")) this.go(this.sel - 1);
      if (I.hit("down") || I.hit("right") || I.hit("confirm")) this.go(this.sel + 1);
      if (m.wheel) this.go(this.sel + (m.wheel > 0 ? 1 : -1));
      if (m.clicked && inRect(m, LX, LY, LW, RH * KEYS.length)) this.go(U.clamp(Math.floor((m.y - LY) / RH), 0, KEYS.length - 1));
    },
    update(dt) { this.t += dt; },
    draw(c) {
      XA.Theme.back(c, this.t, "menu");
      const box = (x, y, w, h) => { c.fillStyle = "rgba(14,22,14,0.9)"; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.strokeStyle = "rgba(200,190,140,0.6)"; c.lineWidth = 1; c.stroke(); };
      const m = I.mouse;
      txt(c, "ALMANAC", LX + 4, 35, 34, GOLD, "left");
      c.fillStyle = inRect(m, BACK.x, BACK.y, BACK.w, BACK.h) ? "rgba(230,150,60,0.95)" : "rgba(196,120,40,0.85)"; c.beginPath(); c.roundRect(BACK.x, BACK.y, BACK.w, BACK.h, 6); c.fill();
      txt(c, "BACK", BACK.x + BACK.w / 2, BACK.y + BACK.h / 2 + 1, 17, "#fff");
      bodyText(c, "Up / down or mouse wheel: next animal  ·  Esc goes back", W - 22, 36, 15, SOFT, "right");
      // the list
      box(LX, LY - 2, LW, RH * KEYS.length + 8);
      KEYS.forEach((k, n) => {
        const y = LY + 2 + n * RH, on = n === this.sel;
        if (on || inRect(m, LX, y, LW, RH)) { c.fillStyle = on ? "rgba(196,120,40,0.9)" : "rgba(255,255,255,0.12)"; c.beginPath(); c.roundRect(LX + 4, y, LW - 8, RH - 1, 5); c.fill(); }
        R.icon(c, k + "_w0", LX + 24, y + RH / 2, 24);
        bodyText(c, Sim.SPECIES[k].name, LX + 44, y + RH / 2, 14, on ? "#fff" : SOFT, "left");
      });
      this.page(c, KEYS[this.sel], box);
    },
    page(c, k, box) {
      const d = DATA[k], sp = Sim.SPECIES[k], x = PX + 22;
      box(PX, PY - 2, PW, PH);
      txt(c, sp.name.toUpperCase(), x, 94, 32, GOLD, "left");
      bodyText(c, d.latin, x, 124, 16, "#fff", "left");
      bodyText(c, "“" + d.meaning + "”", x, 146, 15, SOFT, "left");
      // painting
      const im = pic(k), px = 688, py = 76, pw = 556, ph = 313;
      c.fillStyle = "#1a2618"; c.fillRect(px, py, pw, ph);
      if (im.ok) c.drawImage(im, px, py, pw, ph);
      c.strokeStyle = "rgba(200,190,140,0.8)"; c.lineWidth = 2; c.strokeRect(px, py, pw, ph);
      // facts
      let y = 178;
      for (const [l, v] of [["Lived", d.period + ", " + d.age], ["Length", d.length], ["Weight", d.weight], ["Food", d.food], ["Found in", d.found], ["Named by", d.named], ["In the park", "from island " + sp.lv]]) {
        bodyText(c, l, x, y, 14, GOLD, "left");
        y = wrap(c, v, x + 84, y, 282, 18, 14, "#fff") + 7;
      }
      y = Math.max(y + 8, 414);
      y = wrap(c, d.text, x, y, 614, 22, 16, "#eef3e6") + 12;
      txt(c, "DID YOU KNOW?", x, y, 16, GOLD, "left");
      wrap(c, d.fact, x, y + 24, 614, 22, 16, "#a8e090");
      this.size(c, k, d);
    },
    // the animal next to a grown-up, both in the view of the game: a length runs along a tile edge, 45 degrees off, seen from 30 degrees above
    size(c, k, d) {
      const x = 944, y = 404, w = 300, h = 262, f = R.frame(k + "_w0"), g = R.frame("g0_f0");
      c.fillStyle = "rgba(255,255,255,0.05)"; c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill();
      txt(c, "SIZE COMPARISON", x + 14, y + 20, 16, GOLD, "left");
      const wide = d.metres * Math.SQRT1_2, tall = wide * f[8] / f[7], man = 1.75 * 0.866;
      const s = Math.min(224 / wide, 180 / tall, 104 / man), a = (wide * s) / f[7], b = (man * s) / g[8];
      const left = x + (w - f[7] * a - g[7] * b - 14) / 2, base = y + h - 40;
      const gx = left - g[5] * b, gy = base - (g[8] + g[6]) * b, ax = left + g[7] * b + 14 - f[5] * a, ay = base - (f[8] + f[6]) * a;
      R.shadow(c, ax, ay, f[7] * 0.38 * a, f[7] * 0.15 * a, -0.46);
      R.spr(c, k + "_w0", ax, ay, a);
      R.shadow(c, gx, gy, 6 * b, 2.6 * b, 0);
      R.spr(c, "g0_f0", gx, gy, b);
      bodyText(c, `${d.metres} m  ·  next to a grown-up`, x + w / 2, y + h - 16, 13, SOFT);
    },
  };
})(window.XA);
