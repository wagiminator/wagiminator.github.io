# HELIX DIVER

A side-scrolling shoot'em-up for the browser, a new take on the C64 and Amiga classic *D.N.A. Warrior* (Cascade, 1989).
You pilot a submarine shrunk to the size of a cell through the blood vessels and organs of a human body.
Everything is drawn as Amiga-style pixel art (one sprite pixel = two screen pixels), and the soundtrack comes from a three-voice synthesizer in the style of the C64's SID chip.

## The story

2094. Night after night, HELIX nanites repair the DNA of millions of people. Their inventor, Dr. Ada Lindqvist, lies in a coma: her own prototype swarm has mutated. A rogue code – *Patch Zero* – rewrites her cells, and deep in her brain stem the swarm is growing a transmitter that will send Patch Zero to every HELIX nanite on Earth.

You fly MERIDIAN, shrunk to eight micrometres and injected into Ada's femoral artery. The shrink field holds for one hour. Her immune system takes you for an intruder, and the swarm already knows you are coming. Dr. Mira Okafor guides you from the lab and sends supply capsules.

## This version

## The game

Eight stages – **Bloodstream**, **The Heart**, **The Lungs**, **The Liver**, **The Gut**, **The Lymph Node**, **The Marrow** and **The Brain** – each with its own creatures, music and boss, and an ending with pictures, voices and credits. Every stage brings new creatures, and they get faster, tougher and more numerous from stage to stage.

## Features

- Parallax scrolling in four layers: the vessel far away, the vessel walls, drifting red blood cells and platelets, and big blurred cells passing in front of the screen.
- The heart beats: the vessel walls widen with every beat, the flow pushes forward, the wall edges and the screen edges pulse red.
- Creatures that behave like the body's own: bacilli that divide when shot, phages that cling to the hull and drain it until you shake them off, antibodies that stick and slow you down, macrophages that lunge and swallow the sub, infected cells that swell and burst into virions if you wait too long, polyps that grow out of the vessel wall and spit spores, plaque crawlers that leap off the wall, flagellates that leave toxin behind – and streams of red blood cells that push you aside and soak up shots.
- Growths of the vessel wall come out of it instead of sitting on top of it.
- **The Heart**: valves that slam shut in rhythm and close the whole channel – time your way through. Crawlers that send a bolt across the vessel, mines that discharge on every fourth heartbeat, shield bearers that only drop their shield to fire, cysts full of clot shards that dart on the beat, fibrillating jellies and packs of lancet fish.
- **The Lungs**: the walls breathe and the air pushes the sub. Chains of streptococci that split in two when a link is shot, tar slugs dripping sticky tar, puffballs that burst into clouds of spores, pollen that gets faster with every bounce, dust mites dropping from the roof, smoke wraiths that fade in and out, and walls of mucus to shoot through.
- **The Liver**: Kupffer cells lashing out from the wall, flukes in pairs (kill one and the other goes berserk), rolling gallstones, toxin droplets that split in three – twice –, fat globules and nanite leeches that tunnel through the wall.
- **The Gut**: the walls squeeze in waves that roll towards you. Tapeworms whose head hides behind their segments, salmonella that run and tumble, rolling rotaviruses, goblet cells spraying mucus, dormant spores that hatch if you wait – and friendly gut flora that eat enemy shots (don't shoot them).
- **The Lymph Node**: the whole immune system. Killer T cells that lock on and charge, B cells firing antibodies, dendritic cells with sweeping arms, natural killers that creep up unseen, mast cells whose histamine makes the walls swell, neutrophils casting sticky nets.
- **The Marrow**: struts of bone across the way. Stem cells that turn into nanite soldiers if you are too slow, osteoclasts that eat the bone, megakaryocytes shedding hunting platelets, bone spur launchers and squadrons of chrome blood cells.
- **The Brain**: nerve impulses that flash across the vessel, synapses, glial cells, glitching fragments of Patch Zero, microglia, misfolded prions and swarms of nanite wasps.
- **The Clotmother** (stage 1): a clot that plugs the vessel from wall to wall. Its nanite core hides behind five plates of clotted blood that grow back – and platelets fly in to mend them. It spits sticky clots, whips fibrin strands across the vessel, and when hurt it grows towards you with every heartbeat.
- **The Pacemaker** (stage 2): hangs from the roof of the heart and drives the beat faster and faster. Its core opens only every few beats; on the beat it sends out rings of current with a gap to slip through.
- **The Bellows** (stage 3): a parasite balloon that sucks the sub in while it breathes in and blows it back while it breathes out – its three blowholes can only be hurt then.
- **The Scar Weaver** (stage 4): a nanite spider that spins walls of scar across the vessel; cut your way through to the glowing sac under its body.
- **The Biofilm** (stage 5): a colony that grows back into every gap – carve a tunnel to its core before it closes.
- **The Tribunal** (stage 6): three judges in a turning ring; only the one in front can be hurt.
- **The Forge** (stage 7): the swarm's factory. Destroy its tubes and hit the core while it vents its heat.
- **Patch Zero** (stage 8): the transmitter in Ada's brain stem. Destroy its four emitter nodes, then the eye – before the upload completes.
- **Supply capsule** between the stages, run by Dr. Okafor:
  - **Four sub classes** – Lancet (small and fast, 1 nanobot), Probe (2 nanobots, +8 % damage), Bastion (heavy gunboat, +20 % damage) and Caduceus (the lab's flagship, 3 nanobots, +32 % damage).
  - Main weapons (plasma cannon, spread cannon, pulse laser, helix gun), weapon power, nanobots, homing missiles, enzyme charges, rear and side guns, shield, armour, turbo, smart bombs, repairs and extra subs.
- **Nanobot bay**: place your nanobots freely around the sub by dragging them with the mouse (or with keyboard and gamepad). Nanobots behind the sub fire backwards. In flight there are six formations (Escort, Front, Orbit, Trail, Rear guard, Custom).
- SID-style soundtrack: pulse waves with pulse-width modulation, sawtooth, triangle and noise, bubbling arpeggio chords and octave basses, a resonant filter – its own tune for the title, the supply capsule, every stage and the bosses, plus jingles. The tunes are rendered in the background while the game loads.
- Sampled sound effects and voice announcements; the voice can be switched off.
- Options: music and sound volume (ten steps, 8 by default), voice on/off, scanlines (on by default), screen shake.
- Keyboard, mouse and gamepad controls, fullscreen mode (F), highscore list (top 10, stored in the browser).

## Running it

The game is plain HTML and JavaScript with image files, no build step. Open `index.html` directly, or serve the folder with any static web server, for example:

```
python3 -m http.server 8000
```

and open http://localhost:8000/ in Chrome, Edge or Firefox.

## Controls

| Action | Keyboard | Mouse | Gamepad |
|---|---|---|---|
| Move | Arrow keys / WASD | sub follows the pointer | left stick / D-pad |
| Fire (hold) | Space / J / Y | left button | A / RT |
| Nanobot formation | X / K / Shift | right button / wheel | X / Y / LB / RB |
| Smart bomb | C / L / B | middle button | B / LT |
| Pause | P / Esc | – | Start |
| Fullscreen / mute | F / M | – | – |

In the nanobot bay: drag with the mouse, or Fire/Tab to pick a nanobot and the directions to move it; X changes the formation, Esc goes back.

## Files

- `index.html`, `style.css` – page with one canvas
- `assets/spr/` – sprites (subs, nanobots, intruders, boss parts, items, blood cells, scenery, logo)
- `assets/bg/` – backdrops (far and middle parallax layer per stage), wall textures, title, supply capsule and ending pictures
- `js/assets.js` – list of the bitmaps with their logical sizes, loader
- `js/sfx.js` – sound effects and voices (MP3 as base64, so that they also play from `file://`)
- `js/sid.js` – the SID-style synthesizer: three voices, ADSR envelopes, pulse-width modulation, arpeggios, wave tables, hard restart, a resonant filter; renders a tune into a sample buffer with a seamless loop
- `js/tunes.js` – the tunes, written as note patterns and order lists
- `js/util.js` – helpers, input (keyboard, mouse, gamepad), storage
- `js/audio.js` – renders and plays the music, effects and voices
- `js/gfx.js` – sprites, parallax backgrounds, the heartbeat, textured vessel walls, particles and explosions
- `js/world.js` – the stage, player, sub classes, weapons, nanobots, enemy and boss framework
- `js/body.js` – the creatures of the bloodstream, their attack patterns and the Clotmother
- `js/organs.js` – the heart, lungs and liver: valves, creatures, attack patterns, the Pacemaker, the Bellows and the Scar Weaver
- `js/organs2.js` – the gut, lymph node, marrow and brain: peristalsis, swelling walls, bone struts, nerve impulses, their creatures and bosses
- `js/ending.js` – the ending: scenes, voices and credits
- `js/ui.js` – title, story, options, supply capsule, nanobot bay, HUD, highscores, name entry
- `js/main.js` – loading screen, main loop, scaling, fullscreen, state machine

## License

CC-BY-SA 3.0 – wagiminator.github.io
