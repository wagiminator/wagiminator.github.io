# ALL AS USUAL

A spot-the-difference game played from the other side, for the browser, with voices. You hang upside down from the window frame, you have one endlessly long arm and a crate full of rubbish. Swap the golden egg for a potato, the general for a walrus and the grandfather clock for an ironing board, and hope that nobody notices.

- **They remember what they saw last.** So nobody misses the general if there was a walrus yesterday. Go in small steps, and in the end a child's drawing hangs on the wall.
- **Four homes, and everybody sees badly in a way of their own:** a short-sighted widow, a captain with a parrot that tells on you, a night watchman who only sees outlines in the dark, and a painter without her glasses who only sees colours.
- **32 treasures and 64 stand-ins**, each of them worth a line in the local paper.
- **Music that takes part:** as long as the gramophone is there, a band plays. Once it is stolen, the burglar has to make the music himself.
- **An order of the day** that is the same for everybody, a catalogue to fill, three levels of difficulty, and a finale.

## Controls

| Action | Mouse / keyboard | Touch | Gamepad |
|---|---|---|---|
| Move the arm | move the mouse | tap or drag | left stick |
| Take a stand-in from the crate, swap it for a treasure | left click | tap | A |
| Put a stand-in back | click an empty compartment of the crate | tap it | A |
| Hold the arm still | Space or right button | lift the finger, tap the hand | let go of the stick |
| Move the arm slowly | Shift | | |
| Pause | Esc | round button | Start |
| Fullscreen / mute | F / M | menu | |

1. Pick something from the crate that looks like one of the treasures.
2. Move the arm to the treasure and click: one goes in, the other comes out.
3. Bring the treasure to the window, and that is the money.

The little card above your hand shows what they remember, what is coming, and a face that tells whether they would notice. When somebody looks towards the arm, do not move: a still arm is taken for a coat hook.

## Technology

The game is the native C++ program from the [PC-Games repository](https://github.com/wagiminator/PC-Games/tree/main/PC_AllAsUsual), compiled to WebAssembly; the rules, screens and figures are the same source code. `_tools/cpp-web/` in this repository replaces what touches the computer: drawing goes to canvases of the page, the keys, the pointer, fingers and gamepads come from browser events, results go to the storage of the browser. Texts are always drawn at the resolution of the screen.

The music is not a recording: a second WebAssembly program plays the scores live from short samples in a worker and hands the page half a second of sound at a time. Every home has its own tune in three versions that run in step, and the game only moves the faders.

| File | Content |
|---|---|
| `index.html`, `style.css` | the page and the start screen |
| `platform.js` | canvases, sound, input, storage, the loop |
| `game.wasm`, `music.wasm` | the game and its orchestra |
| `data/game.bin`, `data/sound.bin` | pictures (WebP); effects, voices, samples and scores |
| `fonts/` | the fonts and their licences |

All of it but `index.html` is written by `_tools/cpp-web/build.sh all-as-usual SOURCES`; do not edit it here. The game has to be opened from a web server (`python3 -m http.server`), not from a file.

Samples: Versilian Studios Chamber Orchestra 2 Community Edition, Versilian Community Sample Library, FreePats, steel-string guitar by Jeff Learman (all CC0); decoder: stb_vorbis (public domain / MIT). Fonts: Luckiest Guy (Apache License 2.0), Barlow Semi Condensed and Patrick Hand (SIL Open Font License), some symbols from DejaVu Sans Bold.

License: CC-BY-SA 3.0 – wagiminator.github.io
