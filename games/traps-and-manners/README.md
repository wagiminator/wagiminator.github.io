# Traps & Manners

A 3D comedy of thieves and traps for one or two players in the browser. Lord Barnaby Sett, a badger, and Madame Odette Vair, a stoat, plunder the same party on the same evening. Search the furniture, hide the loot in the laundry hampers and leave surprises for your rival: boxing gloves in drawers, pudding above doors, marbles on the parquet. But mind your manners, the guests are watching. The game is an homage to the 8-bit classic Spy vs. Spy (First Star Software, 1984).

This is the browser edition of the native game in the [PC-Games repository](https://github.com/wagiminator/PC-Games). It is in English; the native version for Linux, Windows and macOS also speaks German.

## Features

- **One trap leads to the next:** a boxing glove throws the victim onto the marbles, the marbles send him to the flypaper. Long chains pay best.
- **Eleven traps** for furniture, doors and floors. Four kinds go into the bag of tricks and refill after a while.
- **Manners:** guests see what happens in front of them. Bow to calm them down, slap your rival when nobody is around, and trade poisonous compliments when somebody is. Too much suspicion, and the butler shows you the door.
- **Four places:** Plumley Manor with its secret passage, the rolling S.S. Marmalade, the Museum of Dubious Antiquities and the narrow Truffle Express.
- **Five events:** a power cut, the Charleston, a long speech, a mouse, a game of hide and seek. At eleven the treasure of the house is unveiled, at midnight only hidden loot counts.
- **Four items** to find, from the false moustache to the forged letter.
- **Two players on one screen:** two views while you are in different rooms, one when you meet. Or alone against a rival with three levels of cunning.
- **A season** of four evenings, and a rehearsal that teaches the trade in a minute.
- **The morning paper** prints the photos of the night.
- Four levels of graphics quality; the 3D resolution adapts itself when the computer is too slow. Settings and the season are stored in the browser.

## Running it

Open https://wagiminator.github.io/games/traps-and-manners/ in a current Chrome, Edge, Firefox or Safari (18.4 or newer for the music) on a computer with keyboard or gamepad. The first visit loads about 36 MB, the music comes piece by piece.

To run it locally, serve the folder with any static web server, for example `python3 -m http.server 8000`, and open http://localhost:8000/. Opening `index.html` directly from the disk does not work, because browsers do not let a page load the engine that way.

## How to play

1. **Search** the furniture for loot and useful items. You can carry three pieces.
2. **Hide** the loot in a laundry hamper. Only hidden loot counts at midnight.
3. **Set traps** where your rival will search, walk or open a door.
4. **Keep your countenance.** Searching or setting traps inside the yellow cone of a guest makes you suspicious. A bow calms things down. When the bar is full, you are thrown out for a while, without your loot.
5. **At eleven** the treasure of the house is unveiled in the main room: 1000 pounds for whoever hides it. It is heavy, and everybody sees who has it.

## Controls

| Action | Keyboard left | Keyboard right | Gamepad |
|---|---|---|---|
| Walk, pass doors | `W` `A` `S` `D` | arrow keys | left stick, D-pad |
| Use: search, hide loot, take, disarm (hold) | `E` | `Enter` | `A` |
| Set the chosen trap | `F` | `.` | `X` |
| Choose a trap | `Q`, `R` | `M`, `,` | `LB`, `RB` |
| Manners: bow, compliment, slap | `Space` | `-` | `B` |
| Sneak and see traps nearby (hold) | left `Shift` | right `Shift` | `LT`, `RT` |
| Use your item | `C` | `L` | `Y` |
| Pause | `Esc`, `P` | `Esc`, `P` | `Start` |

Alone you can use either side of the keyboard, and the mouse as well: the left button uses, the right button sets a trap, the wheel chooses it. With two gamepads each player gets one; with one gamepad the other player takes the keyboard. `F11` switches full screen on and off, `F3` shows the frame rate. The game pauses when the window loses the focus.

## Traps

| Trap | Place | Effect |
|---|---|---|
| Boxing glove | furniture | sends the searcher flying |
| Soot bomb | furniture | goes off in the face, and being filthy looks suspicious |
| Sneezing powder | furniture | ten seconds of sneezing interrupt everything |
| Whoopee cushion | furniture | harmless, loud and socially fatal |
| Bucket of pudding | door | custard on the head and in the eyes |
| Electric doorknob | door | a shocking welcome |
| Marbles | floor | the victim slides on into whatever comes next |
| Flypaper | floor | holds the feet, hammer the use button to get free |
| Spring board | floor | launches the victim through the ceiling into another room |
| Stink perfume | floor | the guests flee, and everyone knows who it is |
| Croquet mallet | floor | bonk: for a while left is right |

## Files

| File | Content |
|---|---|
| `index.html` | page with the loading screen |
| `assets/` | icon, title picture and fonts of the loading screen |
| `page.js` | unpacks and starts the engine, plays the music, full screen, pause when the window is left, keeps the screen on while playing |
| `engine/` | Godot 4.6.2 for the web (WebGL 2, single-threaded, so it needs no special server headers); the `.wasm` file is stored compressed |
| `data/game.pck.gz` | scripts, models, textures and sounds of the game |
| `music/` | six pieces of music, loaded when they are needed |
| `source/` | what differs from the native game: `browser.patch`, the export preset, the import settings of the title picture and `build.sh`, which builds `engine/`, `data/` and `music/` from the [sources in PC-Games](https://github.com/wagiminator/PC-Games/tree/main/PC_TrapsAndManners/sources) |
| `licenses/` | licences of the engine and the fonts |

## Licence

The game is licensed under CC-BY-SA 3.0. Godot Engine is under the MIT licence, the fonts are under the SIL Open Font License; see `licenses/`.
