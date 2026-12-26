# STARHAUL

A 3D space trading and combat game in the spirit of the 8-bit classic *Elite* (1984). It runs in the browser and needs no build step and no server code.

The galaxies, markets, encounters, clouds and sound effects are generated when the game runs. Ships, station, planet surfaces, skies and the music are small files that come with the game. The only library is [three.js](https://threejs.org) (MIT licence). It is included in `lib/`, so the game also works offline. Only the fonts come from Google Fonts.

## Features

- **The universe:** 8 galaxies with 256 star systems each, so 2,048 worlds in total. Every system has its own economy, government, tech level, population, inhabitants and description.
- **3D worlds:** planets with painted surfaces, clouds, an atmosphere, city lights or glowing lava, plus rings and moons. Every system also has a star, a sky with nebulae and a rotating orbital station. The planet that turns in the star map and on the system page is the one you will find there.
- **Trading:** 17 commodities. Prices and stock depend on the economy and change on every visit. Narcotics, firearms and service droids are illegal.
- **Ships:** 7 ships to buy, from the Wren Courier to the Seraph Explorer, with trade-in of your old ship. There are also pirates, police, bounty hunters, traders, asteroids and an alien hive ship with drones.
- **Danger that grows with you:** as a beginner you meet pirates rarely, one at a time and without missiles. They show up more often, in larger groups and more aggressively as your combat rating grows and your ship gets better. Anarchies are always rougher than safe systems.
- **Equipment:**
  - Pulse, beam, military and mining lasers, front and rear.
  - Missiles with target lock and an E.C.M. system.
  - A larger cargo bay and fuel scoops (for canisters and skimming stars).
  - An escape pod, an energy bomb and an extra energy unit.
  - A shield booster, a docking computer and a galactic hyperdrive.
- **Combat:** front and rear shields, energy banks, laser heat, cabin temperature near stars, homing missiles, and big explosions with fireballs, sparks, shockwaves and debris.
- **Flight:**
  - An in-system jump drive with mass lock and interdictions.
  - Hyperspace jumps with a tunnel effect and the occasional misjump.
  - Docking by hand into the spinning slot, or by docking computer (with a waltz, of course).
- **Career:**
  - A combat rating from *Harmless* up to *LEGEND*.
  - A legal status (clean, offender, fugitive) with fines, police and bounty hunters.
  - Bounties and a score.
  - Your career is saved automatically when you dock, and you can keep one backup save.
- **Highscore list** (Hall of Legends), stored locally in the browser. Entering a name is optional.
- **Music:** more than 45 minutes of orchestral and chamber music that follows the flight.
  - Eight calm pieces while you cruise, with short pauses in between.
  - Tension when an enemy closes in, a dramatic battle piece from the first shot on, and a theme of its own for the aliens. After the fight the calm piece goes on where it was interrupted.
  - A waltz on the final approach, chamber music at the station.
  - Every mood is played in random order, and no piece comes again before all others of its mood were heard. This is remembered between sessions.
- **Sound:** an engine hum and many synthesized sound effects.
- **Fullscreen**: press `F` or use the options menu. The screen stays awake while you fly.
- **Controls:** keyboard, mouse and gamepad.
- **Graphics settings:** FAST (no bloom, lower resolution, for slow graphics chips), NICE and ULTRA. All options can be changed in the pause menu as well. With FAST and NICE the 3D view gets a little coarser by itself when the graphics card cannot keep up, and finer again when it can.

## Controls

**Keyboard**

| Key | Action |
|---|---|
| W / ↑, S / ↓ | dive / climb (invertible in the options) |
| A / ←, D / → | roll |
| Q / E | yaw |
| Shift / X | faster / slower |
| Space | fire laser |
| T / M | target lock / launch missile |
| Z | E.C.M. |
| J | jump drive (within a system) |
| Tab | star map (select a destination) |
| H / G | hyperspace / galactic hyperdrive |
| L | docking computer |
| B | energy bomb |
| Delete | escape pod |
| 1 – 4, 5 or C | front, rear, left and right view, chase camera |
| Esc / P | pause |
| F / N | fullscreen / mute |
| V | frame rate display: frames per second, time the game needs per frame, size of the 3D picture |

**Mouse**

- The cursor's offset from the centre of the screen steers.
- Left button fires the laser, right button locks a target and fires a missile, and the middle button cycles through targets.
- The wheel controls the throttle.

**Gamepad**

| Control | Action |
|---|---|
| Left stick | pitch and roll |
| Right stick | yaw |
| RT / LT | throttle |
| A | laser |
| B | missile |
| X | target |
| Y | jump drive |
| LB | E.C.M. |
| RB | chase camera |
| D-pad ↑ / ↓ / ← / → | hyperspace / docking computer / energy bomb / rear view |
| Back | star map |
| Start | pause |

**At the station**

- Switch pages with Q / E, Tab, 1–7, LB / RB or a click.
- In the market, → buys and ← sells. Hold Shift to trade 10 units at a time.

## Getting started

1. You begin docked with 100 credits.
2. In the **MARKET**, buy goods that are cheap here. Food, textiles and furs are cheap in agricultural systems. Computers, machinery and luxuries are cheap in industrial ones.
3. Open the **STAR MAP**, pick a system of the opposite economy within range, and **LAUNCH**.
4. Fly away from the station and press `H` to jump.
5. In the new system, use `J` to cross the distance quickly. Once you are close, dock by hand or with the docking computer.
6. Sell your cargo. Repeat, and spend the profit on better lasers, a bigger cargo bay, fuel scoops and eventually a new ship.

## Testing locally

Double-click `index.html` to open it from the disk, or serve the folder with a small web server, which is the same setup as GitHub Pages:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. A recent Chrome, Edge or Firefox with WebGL is needed.

If the browser cannot start WebGL, the game shows a message instead of a black screen. This happens when graphics acceleration is switched off, or when Chrome on Linux blocks the graphics card. To fix it in Chrome:

1. Open `chrome://settings/system` and switch on "Use graphics acceleration when available", then restart Chrome.
2. Check `chrome://gpu`. "WebGL" should say "Hardware accelerated".
3. If the graphics card is blocklisted, enable `chrome://flags/#ignore-gpu-blocklist`.

## Files

```
index.html             page
style.css              the two canvases (3D view and HUD)
js/util.js             helpers, storage, input (keyboard, mouse, gamepad)
js/audio.js            music player, engine hum and sound effects (Web Audio)
js/starhaul.js         the game, bundled from src/ together with three.js (built by build.sh)
src/galaxy.js          procedural galaxies, systems, descriptions, markets and ranks
src/ships.js           ship classes, equipment, ship and station models with their lights
src/planet.js          planets, rings and moons, in space and as a picture in the menus
src/planetworker.wjs   paints clouds and city lights (runs in a web worker)
src/world.js           renderer, bloom, star systems, beams, explosions, hyperspace tunnel
src/post.js            glow, smoothed edges and tone mapping in one full-screen pass
src/flight.js          flight model, AI, weapons, docking, jump drive, hyperspace, encounters
src/state.js           commander, money, markets, saving, highscores
src/hud.js             cockpit HUD: 3D scanner, gauges, compass, target brackets
src/ui.js              title, station menus, star map, pause, game over, highscores, options
src/main.js            main loop, scaling, fullscreen, state machine
assets/models.js       low-poly models with their textures
assets/fx.js           the pictures of the explosion
assets/sky0-3.js       four skies with nebulae, turned and tinted differently in every system
assets/world/          surfaces of the planets and rings, small.js: reduced ones for the menus
assets/title.webp      title picture
music/                 the pieces of music (MP3)
lib/                   three.js r169 (MIT)
build.sh               rebuilds js/starhaul.js from src/ with esbuild
```

The game is shipped as one classic script, and models and textures are packed into scripts as well. So it also runs from `file://` and needs no import map or module loading.

## Performance

The game is meant to run on modest computers, too:

- Ships have 600 to 1,400 triangles, the station 3,600. A ship is two draw calls, one for the hull and one for all of its lights. Models and textures exist only once, however many ships are around.
- Ground, sea, clouds, city lights and haze of a planet are drawn in a single pass. Only the surface and the sky of the current system are kept in memory.
- Space dust, sparks and lights are moved by the graphics card.
- The music is streamed and decoded by the browser outside of the game loop, one file at a time.
- The way to the screen is short: a compact picture format, a glow made from small copies of the picture, and one final pass.
- In the title screen and while the game is paused the 3D view rests. Behind the station menus it is drawn at half the frame rate.

## Credits

The music, the ship designs and all names are original.
