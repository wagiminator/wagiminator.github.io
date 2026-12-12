# Kumite Crown

A 2D arcade fighting game for the browser in the spirit of the 16-bit fighting games of the early 1990s such as *Street Fighter II* (Capcom, 1991). Eight fighters from all over the world, and one from beyond it, meet for the Kumite Crown: one-on-one bouts over the best of three rounds, with special moves, combos, throws, dizzy and a 99-second timer.
The game is drawn as real pixel art: a fixed palette per fighter, hard outlines and a 640 × 360 screen that is scaled up without smoothing. Names, characters, moves and tunes are original. There is no build step.

## Features

- **Eight fighters**, each with two special moves:
  - Tora (Japan), karate: *Tora Blast* fireball and *Rising Fang* uppercut that beats jumps.
  - Valka (Norway), Norse brawler: *Frost Hammer* ice shockwave along the ground (block it low) and the multi-hit *Storm Spin*.
  - Ginga (Brazil), capoeira: *Meia Lua* dashing spin kick and *Samba Flip* overhead flip kick.
  - Batu (Mongolia), wrestler: armoured *Steppe Charge* and the *Eagle Slam* command grab.
  - Mirae (Korea), pop idol and taekwondo fighter: fast *Heart Beat* sound wave and the *Encore Kick* that beats jumps.
  - Frida (Sweden), ice princess: slow, heavy *Frost Shard* and the *Glacier Glide* sliding kick (block it low).
  - Serafina (Italy), Venetian femme fatale: the dizzying *Bacio Fatale* and the multi-hit *Tarantella* heel spin.
  - Xenth (origin unknown), alien: *Plasma Orb* and *Phase Shift*, a teleport behind the opponent with a claw slash.
- **Fighting system:** light and heavy punches and kicks standing, crouching and in the air; high, low and overhead attacks; blocking by holding back; throws; light attacks that cancel into specials; hit stop, push-back, chip damage on specials, combo counter with damage scaling, knockdowns and a stun meter that leaves the fighter dizzy.
- **Large sprites:** 24 animation frames per fighter, about half the screen high, with a second colour for mirror matches and a dark "shadow" colour for the final boss.
- **Eight stages with parallax:** a far sky layer, a middle layer with buildings and a cheering crowd, and a floor whose rows scroll at different speeds like the raster floors of the arcade boards. Each stage has its own atmosphere: a temple with cherry blossoms, a snowy fjord harbour, a carnival street with fireworks, a steppe festival, a neon pop concert, an ice palace under the aurora, a Venetian canal at sunset and the inside of an alien mothership.
- **Modes:** *Arcade* against the other seven fighters and then your own shadow, with score, time and vitality bonus, continues and a high score; *Versus* for two players on one keyboard or two gamepads.
- **CPU opponent** with three difficulty levels: it blocks, anti-airs, punishes, zones with projectiles and cancels into specials.
- **Sound:** a soundtrack for the title and each of the eight stages, a victory fanfare, punch, kick and impact effects, an announcer ("Round one", "Fight!", "K.O.", "Perfect"…) and voices for every fighter's moves, hits and victory lines.
- **Controls:** keyboard (two players), gamepad, touch screen with stick and six buttons, fullscreen (F), mute (M), optional scanlines.

## Running it

Open `index.html` directly, or serve the folder with any static web server, for example:

```
python3 -m http.server 8000
```

and open http://localhost:8000/ in Chrome, Edge or Firefox. Sound starts after the first key press or tap.

## Controls

| Action | Player 1 | Player 2 | Gamepad |
|---|---|---|---|
| Move, jump, crouch | W A S D (or arrows in one-player modes) | arrows | stick / d-pad |
| Light punch / heavy punch | U / I (or Z / X) | Numpad 4 / 5 (or , / .) | X / Y |
| Light kick / heavy kick | J / K (or C / V) | Numpad 1 / 2 (or M / N) | A / B |
| Special 1 / special 2 | O / L | Numpad 6 / 3 (or / and B) | LB / RB (or LT / RT) |
| Pause | Esc or Enter | | Start |
| Fullscreen / sound | F / M | | |

Special moves: ↓ ↘ → + punch (special 1) and ↓ ↘ → + kick (special 2), or the special buttons. Throw: towards or away + heavy punch next to the opponent. Block: hold back; crouch to block low attacks, stand to block jump attacks.

## Files

- `index.html`, `style.css`: page with one canvas
- `js/util.js`: helpers, storage and input for two players (keyboard, gamepads, touch)
- `js/data.js`: sprite frames with anchors and hit points, stage sizes (generated)
- `js/fighters.js`: the four fighters, normal moves and special moves, the stages
- `js/audio.js`: image loading, music, sound effects and voices
- `js/draw.js`: pixel text, health bars, sparks, projectiles, touch controls
- `js/stage.js`: parallax layers, raster floor and weather
- `js/fighter.js`: one fighter: motion commands, state machine, attacks, specials, throws, boxes and drawing
- `js/fight.js`: one match: rounds, timer, hits and blocks, projectiles, effects, camera and HUD
- `js/cpu.js`: the CPU opponent
- `js/ui.js`: title, character select, arcade ladder, VS screen, fight, continue, ending, options and help
- `js/main.js`: main loop, 16:9 pixel scaling, fullscreen, wake lock
- `img/`: sprite atlases, stage layers, effects, portraits, title art and logo
- `snd/`: music, effects and voices (MP3)
