# PRIMORDIA 2 – The Second Evolution

A vertical shoot'em-up for the browser through eight ages of evolution, made as a homage to the Amiga classic *Xenon 2 Megablast* (1989).
The successor of PRIMORDIA: the same eight ages, now with pixel-art sprites, bosses and backgrounds in the chrome-and-bone look of the late Amiga years,
a sampled breakbeat and acid-house soundtrack, sampled sound effects and a spoken announcer – plus Krix, the trader, who now talks to you. No build step.

## Features

- Eight stages, each in two halves with a trading post in the middle and at the end, and a boss at the end of every stage:
  - The early ages: Primeval Ocean, Fossil Depths, Spore Jungle and Bio Core.
  - **The later ages**: Ice Age, Ember Age, Machine Age and Star Seed. These four stages are much harder:
    - Four parallax layers plus foreground particles.
    - New, tougher and faster enemies that also attack from the sides and from behind. Red arrows at the edge of the playfield warn you where they come from.
    - Their shots do more damage.
    - Fixed obstacles (ice, basalt, steel girders and star crystals) block your ship and your shots.
    - Four new bosses: Mammothrax, Pyrodrake, the Iron Colossus and the Astral Seed.
- **A story and an ending**: the story of the Astral Seed before the first stage (and under STORY in the title menu); after the last boss an ending sequence – the Seed bursts, the race home through all the ages, Professor Voss and Krix the trader with their own voices, life taking its own course again – with its own music and credits for every boss.
- Lots of add-ons that all fire at the same time: blaster (5 levels), side shot, rear shot, cannon, laser, homing missiles, electro balls, drones, mines, zapper, rapid fire, speed and armour – plus health, smart bombs, overdrive and extra lives. Add-ons can be sold back for half the price.
- Capsules during the flight: power, random weapon, speed, health, bomb and overdrive (all weapons at full power for a while).
- Pixel-art graphics: every enemy, capsule and boss is a bitmap sprite (one Amiga pixel = two screen pixels); eight painted backgrounds with a parallax layer above them, textured rock walls with decorations, bitmap obstacles and a title picture.
- Bosses made of several parts: Ammonex with swaying tentacles and a watching eye, Ossarius with a snapping jaw, the Overmind with its claw arms, the Iron Colossus with turning gun turrets and a sliding reactor hatch, and more.
- Sampled soundtrack: a breakbeat, hip-house and acid-house track for the title, the trading post, each of the eight stages, both kinds of boss and the ending, plus jingles. The synthesized tracker soundtrack of the first game is still there (Options → Soundtrack).
- Sampled sound effects and recorded voice announcements for power-ups, weapons, boss warnings and stage ends; Krix the trader speaks his lines.
- Large particle explosions, screen shake (only when enemies explode) and flashes; CRT scanlines (switchable in the options).
- The HUD sits in the screens of a biomechanical cockpit console left and right of the playfield.
- Smooth on fast monitors: the simulation steps with the refresh rate of the screen (60, 120, 144 Hz …); the screen saver is held off while you play.
- Keyboard, mouse and gamepad controls, fullscreen mode (F).
- Highscore list (top 10, stored in the browser); entering a name is optional.

## Running it

Open `index.html` directly in Chrome, Edge or Firefox, or serve the folder with any static web server, for example `python3 -m http.server 8000`, and open http://localhost:8000/.

## Controls

| Action | Keyboard | Mouse | Gamepad |
|---|---|---|---|
| Move | Arrow keys / WASD | ship follows the pointer | left stick / D-pad |
| Fire (hold) | Space / J / Y | left button | A / RT |
| Smart bomb | C / L / B / X | right button | B / X / LT |
| Pause | P / Esc | – | Start |
| Fullscreen / mute | F / M | – | – |

In the trading post, the bomb key or the right mouse button switches between buying and selling.

## Files

- `index.html`, `style.css` – page with one canvas
- `js/util.js` – helpers, input (keyboard, mouse, gamepad), storage
- `js/assets.js` – list and loader of the bitmaps in `assets/spr` (sprites) and `assets/bg` (backgrounds, textures, title, shop, ending pictures, side panels)
- `js/sfx.js` – sampled sound effects and voices (MP3 as base64, so that they also work from `file://`)
- `js/audio.js` – sampled soundtrack (`assets/music`), effects and voices; the synthesized tracker soundtrack and effects as option and fallback
- `js/gfx.js` – sprites, parallax layers, walls, particles and explosions
- `js/deepgfx.js` – later ages: themes with parallax layers, enemy sprites, obstacles
- `js/world.js` – stages, ship and add-ons, enemies, obstacles and bosses
- `js/deep.js` – later ages: stages 5–8, enemies, attack patterns and bosses
- `js/ui.js` – title, story, options, trading post, HUD, highscores, name entry
- `js/ending.js` – ending sequence and credits
- `js/main.js` – main loop, scaling, fullscreen, state machine
