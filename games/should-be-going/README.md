# WELL, WE SHOULD BE GOING

An homage to the PC classic Plants vs. Zombies (2009) in the browser, with voices. It is late, **and nobody is leaving.** Guests stroll across the floor towards the best seats, and once three of them are sitting, the party goes on until breakfast.

Nobody is fought here. You put household remedies in their way: holiday slides, a niece with a recorder, a grandpa whose yawning is catching, a cuckoo clock. They make the guests tired until they go home by themselves. Almost by themselves. Somebody always forgets a jacket.

- **Six parties with 31 evenings:** a garden party, an eightieth birthday, Christmas Eve, New Year's Eve on the roof, a castle where the guests have been staying since 1723, and a coffee parlour between here and the hereafter.
- **Every party has a rule of its own:** musical chairs, presents to open, a countdown with fireworks, secret passages, and a place where time does what it likes.
- **Twenty-two guests, each with an excuse**, and last guests who do not find the door.
- **Thirteen household remedies and one taxi.** Eight of them fit on the table for an evening, and you choose which.
- **An open end for every party:** more and more guests, and you count how many you have sent home.

## Controls

| Action | Mouse | Touch | Keyboard | Gamepad |
|---|---|---|---|---|
| Choose a card | click | tap | `1` to `8` | LB, RB |
| Put it down | click a square, or drag the card there | tap a square, or drag the card there | arrows or `W` `A` `S` `D`, then `Enter` or `Space` | stick or D-pad, then A |
| Clear something away | card with the cross | card with the cross | `X` | X |
| Taxi | card, then lane | card, then lane | `T`, then `Enter` | Y, then A |
| Collect cups, jackets | touch them | tap them | move the frame over them | move the frame over them |
| Pause | button at the top right | button at the top right | `Esc` or `P` | Start |
| Fullscreen / mute | menu | menu | `F` / `M` | |

Coffee pots pour new cups, and cups are what everything is paid with. Guests who get hold of a pot are wide awake again, so keep it at the back. Two guests who meet get talking and recover. Some guests do not feel everything: slides and yawning do not reach the sleepwalker, slides and water go right through the White Lady, and the knight only minds water.

## Technology

The game is the native C++ program from the [PC-Games repository](https://github.com/wagiminator/PC-Games/tree/main/PC_ShouldBeGoing), compiled to WebAssembly; the rules, screens and figures are the same source code. `_tools/cpp-web/` in this repository replaces what touches the computer: drawing goes to canvases of the page, the keys, the pointer, fingers and gamepads come from browser events, results go to the storage of the browser. Texts are always drawn at the resolution of the screen, and every figure is shrunk once to exactly the size at which it is shown.

The music is not a recording: a second WebAssembly program plays the scores live from short samples in a worker and hands the page half a second of sound at a time. Every piece comes in five layers that run in step; with the guests who go home, the players leave one by one.

| File | Content |
|---|---|
| `index.html`, `style.css` | the page and the start screen |
| `platform.js` | canvases, sound, input, storage, the loop |
| `game.wasm`, `music.wasm` | the game and its orchestra |
| `data/game.bin`, `data/sound.bin` | pictures (WebP); effects, voices and samples |
| `data/music.json` | the scores |
| `fonts/` | the fonts and their licences |

All of it but `index.html` is written by `_tools/cpp-web/build.sh should-be-going SOURCES`; do not edit it here. The game has to be opened from a web server (`python3 -m http.server`), not from a file.

Samples: Versilian Studios Chamber Orchestra 2 Community Edition, Versilian Community Sample Library, FreePats, steel-string guitar by Jeff Learman (all CC0); decoder: stb_vorbis (public domain / MIT). Fonts: Lilita One and Fredoka (SIL Open Font License), some symbols from DejaVu Sans Bold.

License: CC-BY-SA 3.0 – wagiminator.github.io
