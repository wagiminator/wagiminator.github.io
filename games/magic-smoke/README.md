# MAGIC SMOKE

A logic puzzle for the browser. Everybody who has ever held a soldering iron knows that electronic devices run on magic smoke: once it gets out, they stop working. So find the faulty parts on the board without letting their smoke out. It is Minesweeper on a circuit: the squares are parts, and the neighbours are not the parts nearby but those at the other ends of the traces.

- **Measuring:** the meter shows on every good part how many of the directly connected parts are faulty. A part without faulty neighbours passes the current on, and the next ones are measured by themselves.
- **The smoke:** measure a faulty part, and it goes up in smoke. You have three spare parts; with the third the board is lost.
- **Parts with their own rules:** a light-emitting diode cannot count, it is only green (nothing faulty next to it) or red. A diode looks in one direction only.
- **No guessing:** every board can be solved by thinking. The hint button explains the next step.
- **Five orders** from customers with peculiar devices, up to three stars each, a **board of the day** that is the same for everybody, and new boards without end in three sizes.

## Controls

| Action | Mouse | Keyboard | Touch | Gamepad |
|---|---|---|---|---|
| Choose a part (its traces light up) | point at it | arrow keys | | left stick |
| Measure | left click | Space or Enter | tap | A |
| Red tape on a part that must be faulty, or off again | right click | X | touch and hold | B |
| Measure everything around a number with enough tape | click on the number | Space on the number | tap the number | A |
| Hint / new board | buttons | H / N | buttons | Y / – |
| Pause | | Esc | round button | |
| Fullscreen / mute | menu | F / M | menu | |

With the clock running, smoke costs 30 seconds and a hint 15. On the board of the day the first solution of the day is the one that counts.

## Technology

The game is the native C++ program from the [PC-Games repository](https://github.com/wagiminator/PC-Games/tree/main/PC_MagicSmoke), compiled to WebAssembly; the rules, screens and figures are the same source code. `_tools/cpp-web/` in this repository replaces what touches the computer: drawing goes to canvases of the page, the keys, the pointer, fingers and gamepads come from browser events, results go to the storage of the browser. Texts are always drawn at the resolution of the screen.

The music is not a recording: a second WebAssembly program plays the scores live from short samples in a worker and hands the page half a second of sound at a time. *Late at the Bench* is a piece for guitar, flute and accordion.

| File | Content |
|---|---|
| `index.html`, `style.css` | the page and the start screen |
| `platform.js` | canvases, sound, input, storage, the loop |
| `game.wasm`, `music.wasm` | the game and its orchestra |
| `data/game.bin`, `data/sound.bin` | pictures (WebP); effects, samples and scores |
| `fonts/` | the fonts and their licences |

All of it but `index.html` is written by `_tools/cpp-web/build.sh magic-smoke SOURCES`; do not edit it here. The game has to be opened from a web server (`python3 -m http.server`), not from a file.

Samples: FreePats nylon guitar, steel strings by Jeff Learman, flute from Versilian Studios Chamber Orchestra 2 Community Edition, percussion from the Versilian Community Sample Library (all CC0); decoder: stb_vorbis (public domain / MIT). Fonts: Righteous, Barlow Semi Condensed, Patrick Hand (SIL Open Font License), some symbols from DejaVu Sans Bold.

License: CC-BY-SA 3.0 – wagiminator.github.io
