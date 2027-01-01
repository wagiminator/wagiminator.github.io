# NOT TIRED!

An homage to the arcade classic Bubble Bobble (1986) for one or two players in the browser, with voices. Two dormice, Nick and Nuck, cannot stop yawning, **and yawning is catching.** That comes in handy in a house with a hundred rooms where a lot of monster children are bouncing on the sofas and not one of them is tired.

- **Yawn at a child**, and it floats up to the ceiling in a snore bubble. Jump against the bubble, plop, it lands in bed, and its dream falls out. If you take too long, it is wide awake. Whoever stands close by is set off as well, and the longer the row, the more it counts.
- **A hundred rooms on eight floors**, with trampolines, a toy train, soap on the floor, boards that keep time with the music, fans, little gravity, and a dark attic.
- **Ten kinds of children**, each with an excuse of its own, and eight big ones.
- **For two on one computer or tablet:** two yawns that meet become a giant yawn, you can stand on each other's heads, and whoever has been caught can be hugged awake.
- **Pillow fights and dream rain** in between, sixty dreams for the album, and three stars to earn in every room.

## Controls

| Action | Nick | Nuck | Touch | Gamepad |
|---|---|---|---|---|
| Walk | A D | ← → | arrows on the left | left stick or D-pad |
| Jump | W | ↑ | arrow up | A or Y |
| Yawn | Space or left Shift | Enter or right Shift | cloud | X, B or right shoulder |
| Drop through a board | S + jump | ↓ + jump | small arrow down | down + jump |
| Short nap (pause) | Esc or P | | round button | Start |
| Fullscreen / mute | F / M | | menu | |

Alone you may use all keys. Two gamepads belong to Nick and Nuck; a single one belongs to Nuck when two are playing. Two players on one tablet have half of the screen each.

Hold the yawn button for a bigger yawn, hold jump to ride on clouds and bubbles. In the options there is a gentler game for little ones: no alarm clock, nine lives, slower children who sleep longer.

## Technology

The game is the native C++ program from the [PC-Games repository](https://github.com/wagiminator/PC-Games/tree/main/PC_NotTired), compiled to WebAssembly; the rules, screens and figures are the same source code. `_tools/cpp-web/` in this repository replaces what touches the computer: drawing goes to canvases of the page, the keys, the pointer, fingers and gamepads come from browser events, results go to the storage of the browser. Texts are always drawn at the resolution of the screen.

The music is not a recording: a second WebAssembly program plays the scores live from short samples in a worker and hands the page half a second of sound at a time. Every piece comes in five layers that run in step; with every child that falls asleep the game takes one of them away, and the sleepers snore on the beat and whistle the notes of the chord.

| File | Content |
|---|---|
| `index.html`, `style.css` | the page and the start screen |
| `platform.js` | canvases, sound, input, storage, the loop |
| `game.wasm`, `music.wasm` | the game and its orchestra |
| `data/game.bin`, `data/sound.bin` | pictures (WebP); effects, voices and samples |
| `data/music.json` | the scores |
| `fonts/` | the fonts and their licences |

All of it but `index.html` is written by `_tools/cpp-web/build.sh not-tired SOURCES`; do not edit it here. The game has to be opened from a web server (`python3 -m http.server`), not from a file.

Samples: Versilian Studios Chamber Orchestra 2 Community Edition, Versilian Community Sample Library, FreePats, steel-string guitar by Jeff Learman (all CC0); decoder: stb_vorbis (public domain / MIT). Fonts: Lilita One and Fredoka (SIL Open Font License), some symbols from DejaVu Sans Bold.

License: CC-BY-SA 3.0 – wagiminator.github.io
