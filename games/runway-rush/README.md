# RUNWAY RUSH

A comic airport time-management game in the spirit of *Airport Mania: First Flight*. It runs completely in the browser, with no build step and no server code. The planes, buildings, icons, airports and the start screen are high-resolution painted sprites; runways, taxiways and effects are drawn at runtime, and all music and sounds are synthesized.

## Features

- **Twelve days at three airports:**
  - Meadow Field (days 1–4)
  - Sunny Sands (days 5–8)
  - Snowpeak Airport (days 9–12)
- **Air traffic control:** planes circle above the airport. Click a plane, then where it should go: the runway to land, a gate to let the passengers off and on, the fuel station, the repair hangar, and finally the runway again to take off. The bubble above each plane shows what it needs next.
- **Growing airports:** a fuel station from day 2, more gates, a repair hangar for smoking planes from day 5 and a second runway from day 8.
- **Smooth traffic:** runways take any number of orders (landing planes keep circling, departing planes wait at the holding point). Every station takes one more plane, which waits on the taxiway in front. Commands can also be given while a plane is still busy; it carries them out as soon as it is free.
- **Happy passengers:** every plane has five hearts that go down while it waits. Planes in the air fly away when they run out of hearts.
- **Bonuses:** gates of the plane's colour give a colour-match bonus, quick commands in a row a combo (up to ×5), and happy planes give more points.
- **Goals and stars:** reach the goal of the day for one star and the expert score for two. Miss the goal and you can try again (three tries).
- **Airport shop:** coins buy upgrades between the days: speedy boarding, turbo pumps, pro mechanics, tow tractors and a comfy lounge.
- **Comic style:** cheerful planes with faces in four colours and four types (Hopper, Jetty, Chunky and Jumbo), spinning propellers, touchdown smoke and puffs from damaged engines.
- **Speech output:** spoken comments such as "Cleared to land.", "Colour match!", "Super combo!" or "Ten seconds left!". This uses the browser's Web Speech API and can be switched off in the options.
- **Music:** a different song for every airport and for the shop, plus many sound effects.
- **Highscore list** (Top Controllers), stored locally in the browser. Entering a name is optional.
- **Fullscreen**: press `F` or use the options menu.
- **Controls:** mouse, keyboard and gamepad (the keyboard and the gamepad move a pointer).

## Controls

| | Mouse | Keyboard | Gamepad |
|---|---|---|---|
| Select a plane / send it | click | arrows / W A S D to move the pointer, Space / Enter to click | stick / D-pad, A |
| Next waiting plane | – | Tab | LB / RB |
| Deselect | right button | – | B |
| Pause | Esc | Esc / P | Start |

`F` toggles fullscreen and `M` mutes the sound.

## Testing locally

Open a terminal in the game folder and run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly from the file system (`file://`) also works in most browsers.

The fonts (Luckiest Guy, Nunito) come from Google Fonts. Without an internet connection, the game falls back to the system fonts. The voices depend on the browser and operating system.

## Files

```
index.html       page
style.css        fullscreen canvas
js/util.js       helpers, input (keyboard, mouse, gamepad), storage
js/audio.js      Web Audio synthesizer and speech output
js/sound.js      the songs and sound effects of this game
js/screens.js    title, options, controls, highscores, name entry
js/sprites.js    sprite atlas table (rectangles in game pixels)
js/game.js       airports, days, planes, gameplay, shop and drawing
js/main.js       main loop, scaling, fullscreen
assets/          sprite atlas, the three airports and the start screen
```

## Publishing on GitHub Pages

Copy the folder as it is, for example to `games/runway-rush/`. All paths are relative.
