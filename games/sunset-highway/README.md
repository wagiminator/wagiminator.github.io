# Sunset Highway

A pseudo-3D arcade road racer for the browser, made as a homage to the 1986 arcade classic *Out Run*.
Pixel-art sprites and landscapes in the style of the mid-80s arcade racers, a sampled radio soundtrack, sampled engine and effects, and voices for the two in the car. No build step.

## Features

- Five rows of stages with a fork at the end of each: keep left or right to choose the next landscape. 15 stages in ten landscapes (beach, desert, forest, canyon, farmland, alps, volcano, city, autumn lake, sunset coast) at day, sunset or night, and five different goals with their own little ending.
- Curves, hills, traffic (cars, taxis, vans, trucks), checkpoints with extended time, a time limit and a route map.
- Two gears (LOW pulls hard, HIGH is fast) with automatic or manual gearbox.
- Pixel art in a low-resolution frame buffer: the convertible, the traffic (cars, taxis, beetles, vans, trucks) and the roadside sprites are bitmaps; the cars turn with the road and show their flanks in curves and at the side of the screen, the convertible leans into the steering.
- Parallax panoramas for every landscape (darker at sunset and at night), title picture and a dashboard radio, animated windmills, crowds, flagman, seagulls, clouds and tumbleweeds.
- A driver and a passenger who comment on the drive (spoken and in speech bubbles), cheer on hill tops, get thrown out of the car in a crash and take it out on each other afterwards; an announcer for start, checkpoints, goal and game over.
- Three sampled radio stations to choose from before the start (and during the race) – latin fusion, city pop and synth rock – plus a sampled engine whose pitch follows the revs, tyre squeal and wind. The synthesized soundtrack is still available (Options → Soundtrack).
- Arcade scanlines (switchable), smooth stepping on 120/144 Hz screens.
- Keyboard, mouse and gamepad controls (analog steering and triggers), fullscreen mode (F).
- Highscore list (top 10, stored in the browser); entering a name is optional.

## Running it

Open `index.html` directly in Chrome, Edge or Firefox, or serve the folder with any static web server, for example `python3 -m http.server 8000`, and open http://localhost:8000/.

## Controls

| Action | Keyboard | Mouse | Gamepad |
|---|---|---|---|
| Steer | ← → / A D | pointer left / right | left stick / D-pad |
| Accelerate | ↑ / W / Space | left button | A / RT |
| Brake | ↓ / S / K | right button | B / LT |
| Gear (manual gearbox) | Shift / X / G | wheel / middle button | X / Y / LB / RB |
| Next radio station | R | – | Back / Select |
| Pause | P / Esc | – | Start |
| Fullscreen / mute | F / M | – | – |

## Files

- `index.html`, `style.css` – page with one canvas
- `js/util.js` – helpers, input (keyboard, mouse, gamepad), storage
- `js/assets.js` – list and loader of the bitmaps in `assets/spr` (sprites) and `assets/bg` (panoramas, title, radio)
- `js/sfx.js` – sampled engine, effects and voices (MP3 as base64, so that they also work from `file://`)
- `js/audio.js` – sampled radio stations (`assets/music`), engine, effects and voices; the synthesized tunes and effects as option and fallback
- `js/gfx.js` – sprites, landscapes and sky
- `js/race.js` – route, track building, pseudo-3D renderer, physics, traffic, the car and its passengers
- `js/ui.js` – title, radio selection, HUD, route map, goal scenes, highscores, name entry
- `js/main.js` – loading, main loop, scaling, scanlines, fullscreen, state machine
