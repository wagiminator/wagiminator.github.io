# X-Fathom

An underwater shoot'em-up for the browser in the spirit of the Amiga classic *X-Out* (Rainbow Arts, 1990), the big brother of X-Abyss.
Everything is drawn as Amiga-style pixel art (one sprite pixel = two screen pixels, few colours per sprite), with a sampled tracker-style soundtrack, sampled sound effects and voice announcements.

## Features

- Eight stages, each with its own pixel-art backdrop in two parallax layers, a rock texture, scenery and its own soundtrack:
  - Coral Shelf, Wreck Graveyard, Magma Vents and The Hive.
  - The **deep zone**: Trench Gate, Crystal Caverns, Frozen Rift and Abyss Core – faster enemies from every side, fixed obstacles and harder shots.
- **A story and an ending**: the story of the Omega Heart before the first stage (and under STORY in the title menu); after the last boss an ending sequence – the heart bursts, the race to the surface through every stage, Tidewatch and Ozzo the trader with their own voices, the reef growing back – with its own music and credits for every ship and every boss.
- Eight bosses: Carcinus, the Abyssal Angler, the Magma Serpent, the Hive Mother, the Iron Leviathan, the Prism Colossus, the Cryo Kraken and the Omega Heart. Their eyes and cores follow your ship.
- **Trading post** between the stages, run by a many-eyed alien trader who comments on your purchases:
  - **Four ship classes** like in X-Out – Sprat (small and fast, 1 satellite), Marlin (2 satellites, +8 % damage), Manta (heavy gunship, +20 % damage) and Orca (premium cruiser, 3 satellites, +32 % damage). Ships you own can be boarded again at any time.
  - Main weapons (pulse cannon, spread cannon, pulse laser, wave gun), weapon power, satellites, homing missiles, depth charges, rear and side guns, shield, armour, turbo, nova bombs, repairs and extra ships.
- **Satellite bay**: place your satellites freely around the ship by dragging them with the mouse (or with keyboard and gamepad). Satellites behind the ship fire backwards. In flight the custom layout is one of six formations (Escort, Front, Orbit, Trail, Rear guard, Custom).
- Sampled soundtrack in the style of late-80s Amiga tracker music (title, trading post, eight stages, two boss themes, ending, jingles). The synthesized soundtrack of X-Abyss can be chosen in the options.
- Voice announcements for power-ups, bosses and the end of a stage; they can be switched off in the options.
- Options: music and sound volume (ten steps, 8 by default; 9 and 10 go louder), voice on/off, sampled or synthesized soundtrack, scanlines (a thin dark line under every pixel row, like on a CRT), screen shake.
- Keyboard, mouse and gamepad controls, fullscreen mode (F), highscore list (top 10, stored in the browser).

## Running it

The game is plain HTML and JavaScript with image and sound files, no build step. Open `index.html` directly, or serve the folder with any static web server, for example:

```
python3 -m http.server 8000
```

and open http://localhost:8000/ in Chrome, Edge or Firefox.

## Controls

| Action | Keyboard | Mouse | Gamepad |
|---|---|---|---|
| Move | Arrow keys / WASD | ship follows the pointer | left stick / D-pad |
| Fire (hold) | Space / J / Y | left button | A / RT |
| Satellite formation | X / K / Shift | right button / wheel | X / Y / LB / RB |
| Nova bomb | C / L / B | middle button | B / LT |
| Pause | P / Esc | – | Start |
| Fullscreen / mute | F / M | – | – |

In the satellite bay: drag with the mouse, or Fire/Tab to pick a satellite and the directions to move it; X changes the formation, Esc goes back.

## Files

- `index.html`, `style.css` – page with one canvas
- `assets/spr/` – sprites (ships, satellites, enemies, bosses, items, scenery, logo)
- `assets/bg/` – backdrops (far and middle parallax layer per stage), rock textures, title, trading post and ending pictures
- `assets/music/` – soundtrack and jingles (MP3)
- `js/assets.js` – list of the bitmaps with their logical sizes, loader
- `js/sfx.js` – sound effects and voices (MP3 as base64, so that they also play from `file://`)
- `js/util.js` – helpers, input (keyboard, mouse, gamepad), storage
- `js/audio.js` – sampled music with seamless cross-fade loops, effects and voices; synthesized tracker music as option
- `js/gfx.js` – sprites, parallax backgrounds, textured terrain, particles and explosions
- `js/deepgfx.js` – deep zone: themes, obstacles, edge warnings
- `js/world.js` – stages, player, ship classes, weapons, satellites, enemies and bosses
- `js/deep.js` – deep zone: stages 5–8, enemies, attack patterns and bosses
- `js/ui.js` – title, story, options, trading post, satellite bay, HUD, highscores, name entry
- `js/ending.js` – ending sequence and credits
- `js/main.js` – loading screen, main loop, scaling, fullscreen, state machine
