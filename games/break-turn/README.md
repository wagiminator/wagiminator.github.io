# Break Turn

Arcade dogfights with aircraft of the Second World War in the browser. No story, no missions, no take-off: choose your nation, aircraft, enemies, wingmen, landscape and time of day, and the fight begins. Shot down? You carry on in the aircraft of your nearest wingman.

This is the browser edition of the native game in the [PC-Games repository](https://github.com/wagiminator/PC-Games).

## Features

- **25 aircraft from five nations:** Germany, the United Kingdom, the USA, Japan and the Soviet Union, from the stubby Polikarpov I-16 to the Me 262 jet. They differ in speed, thrust, turning, roll, firepower and toughness.
- **Any nation against any other:** choose the enemy nation and one aircraft type, or a mixed group.
- **Two views, both fully playable:** a cockpit for every aircraft with its own instrument board and moving needles, and a chase view with a large gun sight.
- **One to twelve enemies and up to eleven wingmen**, four levels from Easy to Ace. Order your wingmen to cover you or to attack.
- **Three landscapes** (Channel Coast, Norwegian Fjords, Ardennes in Winter) at four times of day.
- **Easy to fly:** point with the mouse or the stick, the aircraft banks and pulls by itself.
- **Radio calls** in the language of each nation, with English subtitles.
- Four levels of graphics quality; the 3D resolution adapts itself when the computer is too slow. The settings are stored in the browser.

## Running it

Open https://wagiminator.github.io/games/break-turn/ in a current Chrome, Edge, Firefox or Safari (18.4 or newer for the music) on a computer with mouse and keyboard or a gamepad. The first visit loads about 12 MB. Aircraft (about 1.7 MB each), nations, landscapes and music follow when they are needed.

To run it locally, serve the folder with any static web server, for example `python3 -m http.server 8000`, and open http://localhost:8000/. Opening `index.html` directly from the disk does not work, because browsers do not let a page load the engine that way.

## Controls

| Action | Keyboard and mouse | Gamepad |
|---|---|---|
| Steer | mouse or arrow keys | left stick |
| Guns | left button, `Space` | `RT` |
| Rockets (some aircraft) | right button, `F` | `LT` |
| Boost, brake | `W` or `Shift`, `S` | `A`, `B` |
| Evasive roll | `A`, `D` | `LB`, `RB` |
| Cockpit, chase view | `V`, `C` | press right stick |
| Next target | `T`, `Tab` | `Y` |
| Keep eyes on the target (hold) | `E`, middle button | `X` |
| Look around, behind | –, `R` | right stick, press left stick |
| Wingmen: cover me, attack | `1`, `2` | D-pad down, up |
| Pause | `Esc`, `P` | `Start` |

`F11` switches full screen on and off, `F3` shows the frame rate. The game holds the mouse while you fly; `Esc` lets it go and pauses. It also pauses when the window loses the focus.

## Aircraft

| Nation | Aircraft | Top speed | Rockets | Character |
|---|---|--:|--:|---|
| Germany | Messerschmitt Bf 109 G-6 | 640 km/h |  | The Luftwaffe's standard fighter. Climbs very well, turns well, but cannot take much. |
| Germany | Focke-Wulf Fw 190 A-8 | 655 km/h | 2 | Rolls faster than anything else and fires four 20 mm cannon. Loses out in tight turns. |
| Germany | Messerschmitt Bf 110 G-2 | 560 km/h | 4 | Heavy fighter-bomber. Sluggish but tough, with rockets and a rear gunner. |
| Germany | Messerschmitt Me 262 A-1a | 870 km/h | 12 | The first operational jet fighter. Blisteringly fast, four 30 mm cannon, but wide turns. |
| Germany | Messerschmitt Me 163 B Komet | 950 km/h |  | Rocket fighter. Nothing climbs or accelerates like it. Fragile, and its cannon overheat quickly. |
| United Kingdom | Supermarine Spitfire Mk IX | 655 km/h |  | The legend of the Royal Air Force. Agile, fast and forgiving: ideal to start with. |
| United Kingdom | Hawker Hurricane Mk IIC | 545 km/h |  | Slow, but nothing turns tighter. Four 20 mm cannon and a sturdy airframe. |
| United Kingdom | Hawker Typhoon Mk IB | 663 km/h | 8 | Brawny fighter-bomber with 2200 hp, four cannon and eight rockets. Better in a dive than in a turn. |
| United Kingdom | de Havilland Mosquito FB Mk VI | 610 km/h | 8 | The wooden wonder: two engines, concentrated firepower in the nose and eight rockets. |
| United Kingdom | Gloster Meteor F Mk III | 790 km/h |  | The only Allied jet in service. Very fast and stable, but ponderous on the controls. |
| USA | North American P-51 D Mustang | 700 km/h |  | Fast, well balanced and with the best view all around. Keeps its speed in a turn. |
| USA | Republic P-47 D Thunderbolt | 685 km/h | 10 | Seven tons with eight machine guns and ten rockets. Takes more punishment than any other single-engined fighter. |
| USA | Lockheed P-38 J Lightning | 665 km/h |  | Two engines, twin booms, all guns in the nose. Climbs strongly, rolls slowly. |
| USA | Vought F4U-1D Corsair | 670 km/h | 8 | Carrier fighter with bent wings. Fast, quick to roll and armed with eight rockets. |
| USA | Curtiss P-40 E Warhawk | 560 km/h |  | Shark mouth and a rugged airframe. A slow climber, but good in a turning fight. |
| Japan | Mitsubishi A6M5 Zero | 565 km/h |  | Light as a feather: nothing turns tighter. But a few hits are enough to bring it down. |
| Japan | Kawasaki Ki-61-I Hien | 590 km/h |  | Slender fighter with an inline engine. Good in a dive and agile as well. |
| Japan | Nakajima Ki-84 Hayate | 660 km/h |  | The best fighter of the army: fast, a strong climber and agile. |
| Japan | Kawanishi N1K2-J Shiden-Kai | 630 km/h |  | Four 20 mm cannon and combat flaps for tight turns. Tougher than its predecessors. |
| Japan | Kawasaki Ki-45 Toryu | 548 km/h |  | Heavy twin-engined fighter with a 37 mm cannon and a rear gunner. More agile than it looks. |
| Soviet Union | Yakovlev Yak-3 | 650 km/h |  | Small, light and lively. Hard to beat in a turning fight, but thin-skinned. |
| Soviet Union | Lavochkin La-7 | 665 km/h |  | Brute of a radial engine, two cannon above the cowling. Fast and aggressive. |
| Soviet Union | Polikarpov I-16 Type 24 | 525 km/h | 4 | A flying barrel with an open cockpit. Slow, but it rolls and turns like mad. |
| Soviet Union | Mikoyan-Gurevich MiG-3 | 675 km/h | 6 | Long nose, high speed, light guns. Made for quick passes. |
| Soviet Union | Ilyushin Il-2 M Sturmovik | 485 km/h | 8 | A flying tank with eight rockets and a rear gunner. Slow, but almost indestructible. |

The speeds and characters are tuned for a balanced game. They follow the real aircraft only roughly.

## Files

| File | Content |
|---|---|
| `index.html` | page with the loading screen |
| `page.js` | unpacks and starts the engine, fetches the aircraft, plays the music, full screen, mouse, pause when the window is left, keeps the screen on while playing |
| `assets/` | icon, title picture and fonts of the loading screen |
| `engine/` | Godot 4.6.2 for the web (WebGL 2, single-threaded, so it needs no special server headers); the `.wasm` file is stored compressed |
| `data/game.pck.gz` | scripts, shaders, sounds and everything that every fight needs |
| `data/a_*`, `n_*`, `w_*` | one file per aircraft, nation (radio calls, cockpit walls, dials) and landscape, loaded when they are needed |
| `music/` | title music and four battle pieces |
| `source/` | what differs from the native game: `browser.patch`, the export preset, `packs.gd` (writes the files per aircraft, nation and landscape) and `build.sh`, which builds `engine/`, `data/` and `music/` from the [sources in PC-Games](https://github.com/wagiminator/PC-Games/tree/main/PC_BreakTurn/sources) |
| `licenses/` | licences of the engine and the fonts |

## Licence

The game is licensed under CC-BY-SA 3.0. Godot Engine is under the MIT licence, the fonts are under the SIL Open Font License; see `licenses/`.
