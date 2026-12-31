# ODD STEPS

A rhythm game turned upside down for the browser. Something enormous listens below the desert. It has no eyes, its head is one great ear made of petals, and it learns how you walk. So walk as if nobody were walking: whoever keeps time gets eaten.

- **One button, one step.** What counts is only the pause between two steps, and it must never be the one that is expected.
- **A listener that really learns:** it remembers your last pauses, and it notices habits such as limping, waltzing or going round in circles. The rings in the sand show what it expects.
- **Eight crossings with rules of their own:** booming sand, a feast with treacherously good music, quicksand, a sandstorm, a canyon that answers, and a goat that has decided to come along. At the last one everything is the other way round.
- **An open desert** without end, and a **desert of the day** that is the same for everybody.
- **Three levels of difficulty**, and three ways to play: with rings, with rings that only flash up, or by ear alone.

## Controls

| Action | Keyboard | Mouse | Touch | Gamepad |
|---|---|---|---|---|
| One step | arrow left or right, A, D, Space | left or right button | tap | A, shoulder buttons |
| Put up a thumper | arrow down, T | middle button | tap the thumper, top right | B, X |
| Pause | Esc | | round button | Start |
| Fullscreen / mute | F / M | menu | menu | |

After every step a bright wave runs over the sand. Every pause that you have used leaves a red ring where the wave was, and it fades from step to step. **Take the next step while the wave is white**, that is between the rings. Do not wait for too long either: the water runs out. There are three petals to earn at every crossing: for getting across, for being expected by 20 percent at most, and for a quarter of the water left.

## Technology

The game is the native C++ program from the [PC-Games repository](https://github.com/wagiminator/PC-Games/tree/main/PC_OddSteps), compiled to WebAssembly; the rules, screens and figures are the same source code. `_tools/cpp-web/` in this repository replaces what touches the computer: drawing goes to canvases of the page, the desert on one of its own below the texts, which gets coarser when the computer is slow, the keys, the pointer, fingers and gamepads come from browser events, results go to the storage of the browser. Texts are always drawn at the resolution of the screen.

The music is not a recording: a second WebAssembly program plays the scores live from short samples in a worker and hands the page half a second of sound at a time. Two of the four pieces have no beat at all, on purpose.

| File | Content |
|---|---|
| `index.html`, `style.css` | the page and the start screen |
| `platform.js` | canvases, sound, input, storage, the loop |
| `game.wasm`, `music.wasm` | the game and its orchestra |
| `data/game.bin`, `data/sound.bin` | pictures (WebP); effects, samples and scores |
| `fonts/` | the fonts and their licences |

All of it but `index.html` is written by `_tools/cpp-web/build.sh odd-steps SOURCES`; do not edit it here. The game has to be opened from a web server (`python3 -m http.server`), not from a file.

Samples: Versilian Studios Chamber Orchestra 2 Community Edition, Versilian Community Sample Library, FreePats, steel-string guitar by Jeff Learman (all CC0); decoder: stb_vorbis (public domain / MIT). Fonts: Italiana, Barlow Semi Condensed, Cormorant Garamond (SIL Open Font License), some symbols from DejaVu Sans Bold.

License: CC-BY-SA 3.0 – wagiminator.github.io
