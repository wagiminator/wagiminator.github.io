# Native C++ games in the browser

Builds the browser versions of games from the [PC-Games repository](https://github.com/wagiminator/PC-Games) that are written in C++ with SDL3, Blend2D and miniaudio. The game itself is compiled unchanged to WebAssembly; the files here take the place of those that touch the computer. This folder is not published.

    ./build.sh magic-smoke  .../PC-Games/PC_MagicSmoke/sources
    ./build.sh odd-steps    .../PC-Games/PC_OddSteps/sources
    ./build.sh all-as-usual .../PC-Games/PC_AllAsUsual/sources
    ./build.sh not-tired    .../PC-Games/PC_NotTired/sources
    ./build.sh nothing-on-tonight .../PC-Games/PC_NothingOnTonight/sources
    ./build.sh should-be-going .../PC-Games/PC_ShouldBeGoing/sources

writes everything in `games/<name>/` except `index.html` and `README.md`. `KEEP=1` leaves the packed pictures and sounds as they are, which saves some minutes, and `EFFORT=4` packs them quickly. Needs clang 18 for WebAssembly with wasi-libc and libc++, binaryen, and python3 with Pillow, fonttools and brotli (see the head of `build.sh`).

| File | Content |
|:-|:-|
| `platform.js` | the page: canvases, pictures, texts, Web Audio, keys, pointer, fingers, gamepads, storage, full screen, the loop, loading |
| `style.css` | the page and the start screen |
| `blend2d/blend2d.h`, `blend2d.cpp` | the part of Blend2D that the games use, drawn on canvases of the page |
| `SDL3/SDL.h` | the part of SDL3 that the games use: events, keys, gamepads, time |
| `canvas.cpp`, `audio.cpp`, `store.cpp`, `main.cpp` | take the place of the files of the same name in the game |
| `audio_layers.cpp` | takes the place of `audio.cpp` where the music comes in five layers that fall silent one by one (Not Tired!, Well, We Should Be Going) |
| `effects.js` | what painters and bad aerials do to the finished scene, as one shader (Nothing On Tonight) |
| `music.cpp` | the orchestra as a program of its own for a worker; also unpacks the Ogg files, so every browser can play them |
| `<game>.patch` | changes in the game: Full screen instead of Quit, no choice of language, taps and hints for fingers |
| `pack.py` | pictures to WebP, fonts to WOFF2, everything into two files |

How it fits together:

- All functions that the game calls in the page are in the import module `js`, and there are few of them: a path goes over as one list of numbers, a colour as one number. A frame needs a few hundred calls.
- Two canvases lie on top of each other: the scene (at most 2560 points wide, coarser when the computer is slow) and the texts and buttons above it at the full resolution of the screen.
- A picture that is drawn at less than half its size comes from a chain of halved copies. With `exact: true` in `window.GAME` every picture that is drawn smaller than it is gets a copy of exactly that size, which is then copied point by point; this keeps painted figures sharp and costs memory (Well, We Should Be Going).
- The music is rendered in blocks of half a second, two seconds ahead. Pieces that must run in step are rendered together and played with separate gains.
- Pictures may be packed smaller than the game believes they are (`WIDE`, `SMALL` in `build.sh`); the list in the pack says the old size. Long scores go into `music.json`, which the server sends compressed.
- A game that works on the finished picture pixel by pixel defines `PIXELS`; `Canvas::rows()` and `pixels()` read the canvas back, which is slow, so `effects.js` does the same on the graphics card first.
- A game with buttons for several fingers at once takes them through `FINGER` in `build.sh`.
- The clock of the program is shifted by the time zone, so the "board of the day" changes at local midnight.
- `PLATFORM` in the console of the browser is for tests: `PLATFORM.go("job", 2, 7, true)` starts a state with level, seed and robot, `PLATFORM.step(600)` runs ten seconds at once, `PLATFORM.probe()` tells where the game is. With the same seed the native program (`--test --state job --level 2 --board 7 --auto`) comes to the same result, so the two can be compared picture by picture.

To add a game: a case in `build.sh` (namespace, states, fonts), a patch, and `games/<name>/index.html`.
