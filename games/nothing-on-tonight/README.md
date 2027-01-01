# NOTHING ON TONIGHT

A shooting gallery for people who cannot sleep, in the browser, with voices. An homage to the PC classic *Moorhuhn* (1999). It is seven minutes past three in the morning, there is nothing on, and the only weapon in the house is the remote control. Eight programmes are waiting to be shot to pieces, **and none of them is like the others.**

- **Channel 4, wildlife film:** the shy giants of the steppe are concert grands. Removal men hunt them in pairs.
- **Channel 7, the weather:** mostly grannies, scattered umbrellas. Shoot the symbols off the map, and that is the weather you get.
- **Channel 9, opera:** a tenor dies in fourteen farewells, and the audience has brought tomatoes.
- **Channel 11, teleshopping:** whatever you hit, you get two of it. Please do not inflate the duck.
- **Channel 13, art:** every painting you hit repaints the whole programme in its own manner.
- **Channel 14, live from the moon:** the stars hang on strings, and the moon objects.
- **Channel 16, crime:** a murder in the dining car. Everybody did it.
- **Channel 1, close of transmission:** you will see.

What you shoot out of one programme turns up in the next. Golden beetles carry five buttons that nobody should ever have pressed. There are more than a hundred surprises to discover. A programme takes a minute and a half, a whole night about fifteen minutes, and the night is saved after every programme.

## Controls

| Action | Mouse / keyboard | Touch | Gamepad |
|---|---|---|---|
| Aim and zap | move the mouse, left click | tap | left stick, A |
| Slap the remote control (new batteries) | right click, mouse wheel, Space or R | tap the batteries at the bottom left | B or X |
| Look around | pointer at the edge of the screen, ← → | drag | push the pointer to the edge |
| Freeze frame | Esc | round button | Start |
| Fullscreen / mute | F / M | menu | |

The batteries last for six shots. What is small and far away brings more viewers than what stands in front of you. You cannot lose, people can only fall asleep.

## Technology

The game is the native C++ program from the [PC-Games repository](https://github.com/wagiminator/PC-Games/tree/main/PC_NothingOnTonight), compiled to WebAssembly; the rules, screens and figures are the same source code. `_tools/cpp-web/` in this repository replaces what touches the computer: drawing goes to canvases of the page, the keys, the pointer, fingers and gamepads come from browser events, results go to the storage of the browser. Texts are always drawn at the resolution of the screen.

The music is not a recording: a second WebAssembly program plays the scores live from short samples in a worker and hands the page half a second of sound at a time. Every programme has its own tune in three versions that run in step, calm, big and for a silent film, and the game only moves the faders. The manners of the painters, the silent film, the rewinding tape and the snow on the screen are one shader (WebGL); where there is none, the game paints them itself.

| File | Content |
|---|---|
| `index.html`, `style.css` | the page and the start screen |
| `effects.js` | what painters and bad aerials do to the picture |
| `platform.js` | canvases, sound, input, storage, the loop |
| `game.wasm`, `music.wasm` | the game and its orchestra |
| `data/game.bin`, `data/sound.bin` | pictures (WebP); effects, voices and samples |
| `data/music.json` | the scores |
| `fonts/` | the fonts and their licences |

All of it but `index.html` is written by `_tools/cpp-web/build.sh nothing-on-tonight SOURCES`; do not edit it here. The game has to be opened from a web server (`python3 -m http.server`), not from a file.

Samples: Versilian Studios Chamber Orchestra 2 Community Edition, Versilian Community Sample Library, FreePats, steel-string guitar by Jeff Learman (all CC0); decoder: stb_vorbis (public domain / MIT). Fonts: Bungee, Barlow Semi Condensed, VT323 and Limelight (SIL Open Font License), some symbols from DejaVu Sans Bold.

License: CC-BY-SA 3.0 – wagiminator.github.io
