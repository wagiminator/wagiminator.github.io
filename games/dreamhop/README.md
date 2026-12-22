# DREAMHOP

A cute and cheeky comic jump-and-run for the browser, made as a homage to the jump-and-runs of the 8- and 16-bit years, above all to the 1987 home computer classic *The Great Giana Sisters*.
The heroine Lulu, all inhabitants of her dreams, the levels, the graphics and the music are original. No build step.

## The story

Lulu is just falling asleep when a grumpy Nightmare climbs through her window and steals the morning clock. It breaks into five golden pieces, scattered over the land of dreams – and without the clock, morning will never come. "Not in *my* dream!" says Lulu, and off she hops.
The story is told in pictures by a story teller, and it has a proper ending.

## Features

- Five worlds on a patchwork quilt with fifteen hand-made levels, and every level has an idea of its own:

| | Level | What happens there |
|---|---|---|
| 1-1 | Good Night, Lulu! | a hill that wakes up, a beanstalk to the clouds, a secret cellar |
| 1-2 | Counting Sheep | sheep as trampolines, a stampede across the abyss, a jump over the moon |
| 1-3 | Windmill Row | windmill sails that carry Lulu round, updraughts and gusts, the Grumpy Toadstool |
| 2-1 | Lights Out | a dark cave with watching eyes, crystal bridges that are solid only while the lanterns glow |
| 2-2 | The Crystal Express | a breakneck ride in a mine cart over broken rails |
| 2-3 | The Whale's Bedroom | swimming through an underground lake with currents and bubbles, Mole King Rockbert |
| 3-1 | Sugar Rush | slides of icing, loops, ramps over chocolate, jelly and hot chocolate geysers |
| 3-2 | The Big Gobstopper | a giant greedy candy ball rolls after Lulu and flattens everything |
| 3-3 | The Leaning Cake of Pisa | a climb up a tower of cake while the strawberry milk is rising, the Bubblegum Blob |
| 4-1 | Hop, Click, Hop | blocks that swap with every jump, a toy train and cannons |
| 4-2 | Topsy-Turvy | gravity turns upside down |
| 4-3 | Clockwork | blocks to the beat, pendulums, gears, stamps and conveyor belts, Jolly Jack |
| 5-1 | Moon Hop | hardly any gravity, and stars that draw bridges as constellations |
| 5-2 | Pillow Fight | a flight on a pillow against comets, clouds and a grumpy airship |
| 5-3 | The Nightmare | doors that lie, lightning, upside-down halls – and a last fight that ends differently than expected |

- Three sleeping stars to find in every level, hidden blocks, secret rooms with their own tune, and gems: 100 of them give an extra life.
- Blanket cape (glide and break bricks), star wand (bouncing star shots), clock (sends all enemies to sleep), dream bubble, lightning, hearts and lollipops.
- Hand-drawn comic graphics with cleanly animated figures: thirteen animations for Lulu, 24 kinds of enemies and five big bosses. Painted parallax scenery with a sky of its own for each level, weather, fireflies, light and water.
- A track of its own for each level, the bosses, the secret rooms, the story and the ending, all in seamless loops; sampled sound effects and voices.
- Three hearts, five lives, checkpoints and a world map: every level reached can be chosen again later (saved in the browser).
- Optional scanlines like on an old monitor (Options, off by default).
- Keyboard, mouse and gamepad controls, fullscreen mode (F).
- Highscore list (top 10, stored in the browser); entering a name is optional.

All levels were checked with the game's own rules: every bed, boss, star, gem and ledge can be reached, from the start and from every checkpoint, without any power-up.

## Running it

Open `index.html` directly in Chrome, Edge or Firefox, or serve the folder with any static web server, for example `python3 -m http.server 8000`, and open http://localhost:8000/.

## Controls

| Action | Keyboard | Mouse | Gamepad |
|---|---|---|---|
| Walk, swim, climb, fly | arrow keys / WASD | point where Lulu should go | stick / D-pad |
| Jump (hold = higher) | Space / ↑ / W / Y / J | left button | A / Y |
| Pillow bomb (in the air) | ↓ / S | – | down |
| Shoot stars (with the wand) | X / K / C / Shift | right button | B / X / RB / RT |
| Rabbit hole / door | ↓ / ↑ | point down / up | down / up |
| Pause menu | P / Esc | – | Start |
| Fullscreen / mute | F / M | – | – |

## Files

- `index.html`, `style.css` – page with one canvas; the fonts *Lilita One* (© Juan Montoreano) and *Fredoka* (© The Fredoka Project Authors) are embedded, both under the [SIL Open Font License 1.1](https://openfontlicense.org)
- `js/util.js` – helpers, input (keyboard, mouse, gamepad), storage
- `js/assets.js` – list and loader of the pictures in `assets` (sprite atlas, skies, ground, story)
- `js/core.js` – the rules: tiles, slopes, movement, Lulu and the course of a level; no drawing in there
- `js/things.js` – items, contraptions, set pieces and enemies
- `js/bosses.js` – the five bosses
- `js/levels.js` – level builder and the fifteen levels
- `js/sfx.js` – sound effects and voices (MP3 as base64, so that they also work from `file://`)
- `js/music.js`, `assets/music` – loop points and the tracks (MP3 as base64 scripts, loaded when needed)
- `js/audio.js` – player for music, effects and voices
- `js/gfx.js` – sprites, particles, parallax scenery and the painted ground
- `js/game.js` – camera and the whole picture of the game
- `js/ui.js` – loading, title, story, world map, HUD, pause, results, ending, highscores, name entry
- `js/main.js` – main loop, scaling, fullscreen, scanlines, state machine
