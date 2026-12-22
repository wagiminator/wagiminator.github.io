# Ironfall

A run-and-gun action platformer for the browser, made as a homage to the C64/Amiga classic *Turrican* (Rainbow Arts, 1990).
Huge labyrinths in all directions, pixel-art graphics in the look of the late Amiga years, a sampled soundtrack and a lot of explosions. No build step.

## Features

- Twelve stages in six worlds, no two of them built alike:
  1. **Landing Zone** – cross the canyon over floating rocks high in the sky, on the ground or through three storeys of caves.
  2. **Sunset Ridge** – up a whole mountain, inside and outside. Boss: the **Iron Fist**.
  3. **The Big Fall** – down a chasm with side caves, updrafts and waterfalls.
  4. **Drowned Temple** – flooded halls behind gates that red switches open. Boss: the **Crystal Widow**.
  5. **Sunken City** – the suit dives: swim freely in all directions through caves, flooded halls and a wreck, with currents, two switches and a crowd of sea creatures.
  6. **Hive Gate** – a living maze of flesh, acid and eggs.
  7. **Brood Chamber** – a spiral that winds into the heart of the hive. Boss: the **Hive Mind**.
  8. **Steel Foundry** – conveyor belts, presses and molten steel.
  9. **Assembly Tower** – climb the factory from the cellar to the roof. Boss: the **Titan Walker**.
  10. **Reactor Run** – strap on the jetpack and fly through the supply tunnel. Boss: the **Dreadnought**.
  11. **Core Access** – all the way up: fans, lifts, force fields and gates.
  12. **The Overmind** – a last maze with three gates and a final boss in three phases.
- **Labyrinths instead of corridors**: most of a stage lies off the direct way. Hidden blocks that only appear when they are shot, cracked walls, false walls, secret chambers and low tunnels that only the gyroscope fits through are full of diamonds, weapons and extra lives.
- **Map** (Tab): shows what you have already seen, checkpoints, lifts, switches, closed gates and where the exit is.
- One-way ledges, crumbling ledges, lifts in both directions, fans that carry you up their shafts, conveyor belts, presses, pulsing force fields, spikes, water, acid, molten steel and plasma. Checkpoints and a time limit.
- Every ledge, item, lift and switch was checked with the game's own physics: all of them can be reached, there is no place without a way out, and a test player has finished all twelve stages.
- 46 enemy types, all of them animated, many with an attack of their own. Every stage has at least one inhabitant that lives nowhere else: canyon rays, charging rams, crystal bats, stone idols that wake up, snapping plants, bursting ticks, robots that throw molten steel, grabber drones, ramming interceptors, prism eyes with a cutting beam and teleporting reapers. The Sunken City has seven of its own: jellyfish, piranhas, anglerfish, electric eels, crabs, submarines and squids.
- Six bosses that fill the screen; the view widens for the fight. Supplies fall into the arena when it takes longer.
- Weapons:
  - Five main weapons with four power levels each: Spread Shot, Laser, Rebound (bounces off walls), Flamer and Homing missiles.
  - The **lightning beam**: hold it and sweep it around like the famous Turrican whip.
  - **Power lines**: two energy walls sweep across the whole screen.
  - **Gyroscope**: turn into an invulnerable wheel, roll through narrow tunnels and drop mines.
- 100 diamonds or every 100,000 points give an extra life. A stage that has been reached once can be chosen in the title menu.
- Pixel-art graphics: title picture, animated sprites, eleven backdrops with a parallax layer in front of them, textured rock with scenery, ending pictures. One Amiga pixel is two pixels of the 1280 x 720 screen. CRT scanlines can be switched on and off in the options.
- Sampled soundtrack with a track of its own for each of the twelve stages, the title, the bosses, the last boss and the ending, all of them in seamless loops. The synthesized tracker soundtrack is still there, also with a tune for every stage (Options → Soundtrack).
- Sampled sound effects and a recorded announcer for weapons, extras, checkpoints, gates, stages and bosses.
- Keyboard, mouse (360° aiming) and gamepad controls (twin-stick aiming with the right stick), fullscreen mode (F).
- Top 10 highscore list stored in the browser; entering a name is optional.

## Running it

Open `index.html` directly in Chrome, Edge or Firefox, or serve the folder with any static web server, for example `python3 -m http.server 8000`, and open http://localhost:8000/.

## Controls

| Action | Keyboard | Mouse | Gamepad |
|---|---|---|---|
| Run / aim | Arrow keys / WASD | – | left stick / D-pad |
| Aim freely | – | pointer | right stick |
| Jump | Space / K | – | A |
| Fire (hold) | J / X / N | left button | X / RT |
| Lightning beam (hold) | L / C, ↑/↓ rotates it | right button | Y / RB |
| Power line | I / V / B | middle button | LB / LT |
| Gyroscope | Shift / G / U | wheel | B |
| Crouch / drop through a platform | ↓ / ↓ + Jump | – | down / down + A |
| Look up / down | hold ↑ / ↓ | – | hold up / down |
| Map | Tab | – | Back |
| Pause | P / Esc | – | Start |
| Fullscreen / mute | F / M | – | – |

In the flight stage the direction keys steer the jetpack freely. Under water they let the suit swim in all directions, and jump gives a short boost; the gyroscope stays dry.

## Files

- `index.html`, `style.css` – page with one canvas; the pixel font *Press Start 2P* is embedded in the style sheet (© 2012 The Press Start 2P Project Authors, [SIL Open Font License 1.1](https://openfontlicense.org))
- `js/util.js` – helpers, input (keyboard, mouse, gamepad), storage
- `js/assets.js` – list and loader of the bitmaps in `assets/spr` (sprites) and `assets/bg` (backdrops, textures, pictures)
- `js/phys.js` – tiles, movement, collisions, lifts, fans and conveyor belts
- `js/maps.js` – the maps of the twelve stages
- `js/levels.js` – worlds, stages and the map loader
- `js/sfx.js` – sampled sound effects and voices (MP3 as base64, so that they also work from `file://`)
- `js/music.js` – loop points of the tracks
- `js/audio.js` – sampled soundtrack (`assets/music`: MP3 as base64 scripts, loaded when needed), effects and voices; the synthesized soundtrack and effects as option and fallback
- `js/gfx.js` – drawing helpers, sprites, particles and explosions
- `js/sprites.js` – the player's suit, items and projectiles
- `js/themes.js` – the six worlds: backdrops, tiles, liquids, force fields and ambient particles
- `js/game.js` – player, weapons, items, checkpoints, camera and stage flow
- `js/enemies.js`, `js/bestiary.js` – enemy types
- `js/bosses.js` – the six bosses
- `js/ui.js` – loading screen, title, options, controls, HUD, map, ending, highscores, name entry
- `js/main.js` – main loop, scaling, scanlines, fullscreen, state machine
