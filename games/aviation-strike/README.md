# Aviation Strike

A real-time strategy game for the browser in the spirit of *Sudden Strike* (Fireglow / CDV, 2000), set in the same fictional conflict of 2031 as *Aviation General*. The focus is on the helicopters: attack helicopters that pop up from cover to fire, transport helicopters for air assault, FARPs that follow the front, paratroopers, attack UAVs and the enemy air defence.

Play it at https://wagiminator.github.io/games/aviation-strike/

**Version 1.2.1:** the turrets are cut off at the turret ring and turn about its middle, vehicles and wrecks lean sideways with the slope, every FARP stands on an open field (nothing grows on it, and it can only be set up where the trucks and all four pads have room), and real Tigers of the Bundeswehr in the title picture.

**Version 1.2 – vehicles, helicopters and aircraft after photos:** all 24 types of the Bundeswehr and of the Russian Ground Forces (all but the attack UAV, which all armies share, and the soldiers) are built anew after photos of the real ones – shape, proportions, real size in metres and camouflage. Road wheels, tracks and tyres are round and closed, and the hull is closed under the turret. The models have fewer triangles than before (2,200 to 5,300 instead of about 7,000 to 8,000) and are in `assets/models/` (2.3 MB together). The types of the US Army and of the People's Liberation Army keep their models for now. The photographers are listed in [assets/models/CREDITS.md](assets/models/CREDITS.md).

**Version 1.1 – look and feel:** new light with a sky, haze and moving cloud shadows (a different time of day from battle to battle), trees and bushes made of leaves, grass and wheat in the wind, a river that reflects the sky, land up to the horizon, explosions, smoke and fire from a fluid simulation, burning wrecks, tracks in the ground, camera shake, an opening flight for every battle, a camera behind the unit (C), a new battle display, a new title screen, real sound effects and music that follows the fighting. The rules, the units and the balance are unchanged. See *Look and sound* and *Graphics quality* below.

**Version 1.0:** start screen, tutorial and the campaigns of all four armies – the **Bundeswehr**, the **Russian Ground Forces**, the **US Army** and the **People's Liberation Army** (eight battles each) – with graphics made with **Higgsfield** (GPT Image 2.6): photo maps of the tutorial and of the 32 campaign battles, each made from the layout plan of its map, and a sprite atlas of top-down units (tanks, IFVs and howitzers with hull and turret apart, so the turret turns on its own), helicopters without rotor blades (the rotor is turned by code), the A400M, Il-76, C-17 and Y-20, drones, soldiers of all four armies in several poses, houses intact and destroyed, and the FARP. The graphics drawn by code remain only as a fallback when the pictures cannot be loaded. The soldiers speak: short radio calls in the language of their army (German, Russian, English, Mandarin), made with Higgsfield (ElevenLabs v4). No build step.

**3D view** – the default (menu *View*, or `index.html?2d` for the top-down view; without WebGL 2 the game stays in 2D): the same simulation, drawn with three.js on the height grid of the map with the photo map on top, forests and houses in 3D, and 3D models of all units of the tutorial and of the four campaigns, of the FARP fuel truck and of the soldiers of all four armies made with **Higgsfield**: the German and Russian ones after photos (GPT Image 2.6 and Hyper3D Rodin 2.5, then rebuilt with few triangles by `tools/models/build.py`), the others from the pictures of Aviation General (GPT Image 2.6 and Tripo H3.1). The 2D view stays as it was. The relief of all maps is 1.5 times higher than before, so hills show in 3D – line of sight uses the same heights in both views.

## Features

- **3D view:** a free RTS camera (turn with Q/E or the middle mouse button, tilt with PageUp/PageDown, zoom with the wheel towards the cursor); the terrain is the 8 m height grid of the map with the photo map on top and, up close, fine structure per kind of ground (meadow, forest floor, gravel, marsh, water, and field rows of plough, wheat or crop after the colour of the photo, turned from parcel to parcel); about 13 000 trees in the forests of the tutorial (see-through around your units and the cursor), hedgerows of bushes with single trees between the fields, houses that fall to ruins, houses with plastered, windowed walls (shutters, doors, barn doors, attic windows, a plinth) and tiled roofs that fall to broken, sooty walls around a heap of rubble; bridges with a deck; tanks, IFVs, howitzers and air defence with turrets that turn, helicopters with rotors turned by code and turning tail rotors, the transport aircraft and the drones as 3D models; a set-up FARP with four landing pads of steel matting, a camouflage net on poles over two fuel trucks, fuel bladders, ammunition crates, hoses to the pads, a tent and a windsock; soldiers as 3D models of their army (Flecktarn, Russian, OCP and PLA camouflage) running, kneeling or lying in cover; fog of war, the Go/No Go overlay, objectives, range rings and order paths drawn on the ground; muzzle flashes, tracers, missiles, explosions, smoke and burning wrecks. Until its model has loaded (or when it cannot be loaded) a unit is drawn as a simple body built by code. Switch between 2D and 3D in the title menu or in the pause menu at any time.
- **Look and sound** (3D view):
  - *Light:* four times of day (morning, noon, evening, overcast; chosen per battle, table `AS.Env3.LIGHTS`), a painted sky that is also reflected by vehicles and water, haze towards the sun, shadows of passing clouds, the fog of war as cold, pale light on everything, explosions that light up their surroundings, and a picture finish with glow, tone mapping, colour grading and a little sharpening.
  - *Land:* the picture of the map is mirrored beyond its border and rises into hills, so there is a horizon; four kinds of broadleaf trees, spruces and bushes from leaf pictures near the camera and pictures of these trees (baked when the battle starts, seen from six heights) farther away; hedgerows stand where the photo shows strips of bushes (without a photo: on the borders of the parcels); grass, crops and wheat take their colour from the photo and are pressed down by vehicles.
  - *Effects:* flipbooks of explosions, smoke, dirt and fire, computed with a small fluid simulation for this game; muzzle flashes at the real muzzle, recoil, tracers in bursts, missiles with unbroken trails, rockets and shells that leave the launcher and fall from the sky, sparks and flying debris, craters, burn marks and track prints on the ground, dust behind vehicles and under rotors, turrets thrown off, helicopters that fall and burn, smoke from chimneys, flags over the objectives.
  - *Camera:* smooth, flatter near the ground and steeper from high above, shakes with near explosions; every battle opens with a short flight over the land (click or key to skip; left out when the system asks for less motion); C puts the camera behind the selected unit.
  - *Display:* unit card with portrait, command tiles with icons and keys, specials with a clock, control groups, objectives with arrows at the border of the screen, map symbols instead of vehicles from high above, pings on the minimap, banners for objectives, a red pulse when own units are lost.
  - *Sound:* one file of effects with variations; far shots arrive later and darker and come from their side; loops for rotors, engines, birds and the distant front; music for the title, for calm and for the fight, mixed by what is going on. Loudness of music and effects in the pause menu.
- **Graphics quality** (title and pause menu): *auto* starts with a guess by the name of the graphics card, measures the frame rate and goes down while it is slow, up again while it is fast, and keeps the level found. *high*: everything; *medium*: shorter distance for leaf trees and grass, simpler ground; *low*: no picture finish, trees as pictures, shadows only of units and houses, 70 % resolution – in tests on a software renderer about as fast as *low* of version 1.0; *minimal*: half resolution, no shadows. If that is still too slow there is the 2D view.
- **Real time with pause:** Space pauses the battle; orders can be given while paused. Speed 1× or 2×.
- **Terrain from Aviation General, on an 8 m grid:** Go / Slow Go / No Go for tracked, wheeled and foot units (forests are No Go for tracked vehicles except on roads, the marsh is No Go for wheeled vehicles, the river is crossed at the two bridges, the ford, by swimming infantry or by the amphibious BMP-3), four kinds of ground, heights with a hillshade, villages with houses that artillery can destroy.
- **Line of sight and spotting:** forests, houses and ridges block the view. Units in forests and villages are seen only from close by, or when they fire. Reconnaissance vehicles see further into cover and move under cover themselves: the enemy spots them only at half the usual distance unless they fire. Fog of war shows what your units can see; red crosses mark where enemies were last seen.
- **Combat:** tank guns, autocannons, anti-tank missiles in flight, infantry with rifles and anti-tank weapons, howitzers and the MARS II (salvos of three guided rockets) firing at what your spotters keep in sight, air defence guns and missiles.
- **Sharper terrain when zoomed in:** the visible part of the map is enlarged in 128 m tiles in steps of two with an unsharp mask (SVG convolution filter) and cached.
- **Ranges:** all weapon ranges and sights are half of the values in the tables of `data.js` (factor `AS.RANGE`). The V overlay shows sight (white), ground weapon ranges (yellow), weapons that also fire at aircraft (blue) and minimum ranges of the selected units; the circles are the shortened ranges of the game, their labels name the weapon and its real range.
- **Counter-battery radar:** every gun or rocket launcher that fires is located and visible to the other side for 15 seconds (pulsing ring). The computer's artillery answers with counter-battery fire; you can do the same. Armour is strongest at the front. Infantry is safer in forests and villages and can dig in.
- **Experience:** hits and kills earn up to three stars (better aim, faster reloading, a little more sight). At the end of a battle the survivors and their experience are stored for the campaigns.
- **Helicopters:**
  - fly low (12 m) behind trees and ridges and pop up (40 m) to fire – air defence sees them better in that moment; against helicopters in low-level flight the air defence reaches only about two thirds of its range (dashed inner circle of the T overlay);
  - use fuel all the time and return to the FARP by themselves when fuel or missiles run low (or with R);
  - land on the FARP pads to refuel, rearm and be repaired (four pads, so four helicopters at a time); on the ground they are easy targets;
  - run out of fuel → emergency landing; a FARP set up next to them refuels them.
  - **Tiger UHT** with PARS 3 LR and Stinger, **H145M LKH** with 8 × Spike ER2 (fires at anything your units spot, 600 m), **NH90** for air assault, enemy **Ka-52M** flying sorties from its own FARP.
- **FARP that moves by land:** pack up (30 s) → drive as a column of trucks → set up (45 s, on open firm ground with room for the trucks and all four pads). No service while packed up.
- **Air assault:** select infantry, right-click an NH90 to board; select the NH90, press U and click a landing zone. It lands, unloads and flies back to the FARP.
- **Specials:** paratroopers from an A400M (once per battle, wind scatter, air defence on the route), long range attack UAVs (10 drones, every 2 minutes, air defence shoots some down), LUNA NG reconnaissance UAV.
- **Computer opponent:** knows only what its units spot; holds posts at the objectives and strikes at enemies that come close; infantry digs in; a tank reserve counter-attacks lost objectives; the artillery fires short missions at spotted groups; the Ka-52 attacks from its fixed FARP.
- **Tutorial – Operation Brückenkopf:** take Ostwalde, Furtbach, Hill 312 and Kreuzfeld within 40 minutes. A coach panel walks through 17 tips (camera, selection, groups, Go overlay, scouting, attack, artillery, helicopters, air defence, FARP service, moving the FARP, air assault, paratroopers, attack UAVs); each tip waits until you have tried it. Winning the tutorial unlocks the campaigns.
- **Campaigns:** four armies (Bundeswehr, Russian Ground Forces, US Army, People's Liberation Army) with eight battles each, as in Aviation General. Playable now:
  - **Germany** – Border Watch, The Mill Valley, Hold the Ridge, Forest Road, Twin Bridges, Counterstroke, The Long River, Gates of the Capital.
  - **Russia** – Recon in Force, Marsh Road, The Bend, Hill Country, Night Bridge, Rearguard, Breakthrough, Last Line. The core force: 3 T-90M, 2 T-80BVM, 3 BMP-3, 4 motor rifle squads, 2 Tigr-M, 2 Msta-S, Tornado-S, Pantsir-S1, 3 Ka-52M, 2 Mi-8AMTSh; specials Il-76 with VDV paratroopers, attack UAVs and the Orlan-10.
  - **USA** – Beachhead Valley, Route Iron, Hold the Pass, River of Hills, Air Cavalry, Firebase, Highland Push, The Citadel, on a temperate island in the Pacific against the PLA (ZTZ-100, ZTZ-99A, ZBD-04A, ZBL-08, PGL-625, HQ-17A, PCL-181, PHL-16, Z-10). The core force: 3 M1E3, 1 M1A2, 3 M2A4 Bradley, 4 infantry squads, 2 JLTV, 2 M109A7, HIMARS, M-SHORAD, 3 AH-64E, 2 UH-60M; specials C-17 with the 82nd Airborne, attack UAVs and the MQ-1C.
  - **China** – First Contact, Terraced Hills, Hold the Crossing, Valley Thrust, Lightning Bridges, The Dam Road, Mountain Gate, Decisive Battle: the landing force on the same Pacific island against the US Army (M1E3, M1A2, M2A4, Stryker, JLTV, M109A7, HIMARS, M-SHORAD, NASAMS, AH-64E). The core force: 3 ZTZ-100, 1 ZTZ-99A, 3 ZBD-04A, 4 infantry squads, 2 CSK-181, 2 PCL-181, PHL-16, PGL-625, 3 Z-10, 2 Z-20; specials Y-20 with PLA airborne troops, attack UAVs and the CH-4.
  - Some battles are defences (three for Germany, two each for Russia, the USA and China): hold at least the given number of objectives until the time is up (or until the attack has been beaten off); the enemy attacks in waves. The others are attacks as in the tutorial.
  - The core force (Germany: 4 Leopard 2A8, 3 Puma, 4 Panzergrenadier squads, 2 Fennek, 2 PzH 2000, MARS II, Skyranger, 2 Tiger, 2 H145M, 2 NH90) carries over from battle to battle: survivors keep their experience and gain a bonus for surviving, losses are gone. Each battle adds a few reinforcements. Units of the same type that survived the tutorial pass their experience on to the core force.
  - Progress is stored in the browser; the campaign screen shows the battles, the core force and the next reinforcements, and can restart the campaign.
- **Database** (title menu and pause menu), taken over from Aviation General: every system of the four armies – Bundeswehr, Russian Ground Forces, US Army, People's Liberation Army – with its picture, what it is, its real top speed and the real ranges of its weapons, its values in the game (protection, reload, damage, ammunition) and how to play it. The helicopters are shown with their rotor (pictures rendered for Aviation General). Systems that are not in a battle yet are marked “later”.
- **Voices:** your troops answer orders over the radio (“Jawohl!”, “Verstanden.”, “Zu Befehl!”, “Wird gemacht.”, “Feuer frei!”) and report contact, losses, objectives taken or lost and victory (“Wir haben den Gegner geworfen!”) – in the language of the army you lead. Enemy soldiers on the screen shout in theirs when they come under fire, fall or are thrown out of a village. Menu item *Voices* switches them off.
- Mouse, touch (tap, drag, pinch; *Box* button for box selection), keyboard and gamepad; fullscreen; minimap.

## Running it

The pictures (`atlas_v4.webp`, 400 KB, `map_tutorial.jpg`, `map_de1_v2.jpg` … `map_de8_v2.jpg`, `map_ru1.jpg` … `map_ru8.jpg`, `map_us1.jpg` … `map_us8.jpg` and `map_cn1.jpg` … `map_cn8.jpg`, about 1.5 MB each) and the voices (`voice_DE.mp3`, `voice_RU.mp3`, `voice_US.mp3`, `voice_CN.mp3`, about 120 KB each; files of older versions in `assets/` can be deleted) are loaded from `assets/` if they are there, otherwise from the Higgsfield CDN – so the first start needs an internet connection. The campaign maps are loaded only when their battle starts. `tools/get-assets.sh` (Linux/macOS) or `tools/get-assets.ps1` (Windows PowerShell) copies them into `assets/`; after that the game runs offline and can be published with them.

Serve the folder with any static web server, for example

```
python3 -m http.server 8000
```

and open http://localhost:8000/ in Chrome, Edge or Firefox. Opening `index.html` directly from the disk works as well (in 3D the photo map then cannot be used by WebGL; the painted terrain is shown instead – use a web server for the 3D view).

The 3D view loads `lib/three.min.js` (three.js r187 with the GLTF loader, Meshopt decoder and fat lines, 840 KB) when it is used for the first time, and the 3D models from `assets/models/` or the Higgsfield CDN (56 models: the 24 German and Russian ones, 2.3 MB, are in the folder; `tools/get-assets.sh` / `.ps1` copies the others as well). It needs WebGL 2 (all current browsers). `index.html?unlock` opens the campaign overview without winning the tutorial.

## Controls

| Action | Mouse | Keyboard | Gamepad |
|---|---|---|---|
| Select | click, drag a box, double-click = same type on screen, Shift adds | Tab next unit | A |
| Move / attack | right-click ground / enemy | – | B |
| Attack-move | – | A, then click | – |
| Stop · hold position · fire at will | buttons | S · H · X | – |
| Dig in (infantry) | button | D | – |
| Land · unload · back to FARP | buttons | L · U · R | – |
| FARP pack up / set up | button | P | – |
| Groups | – | Ctrl+1…9 store, 1…9 select (twice: jump) | – |
| Camera | right/middle drag, screen edge, wheel, minimap | arrow keys, + − | right stick, LB RB |
| 3D camera: turn · tilt · north up | middle drag, ⟲ ⟳ buttons | Q E · PageUp PageDown · Home | – |
| Camera behind the selected unit (3D) | *Follow* tile; drag turns, wheel zooms | C (arrow keys or Esc leave) | – |
| Overlays | buttons above the minimap | G Go/No Go · V sight and weapon ranges · T air defence | – |
| Pause · tips · menu | buttons | Space · F1 · Esc | Start · – · Back |
| Fullscreen · sound | – | F · M | – |

The graphics drawn by code are only a fallback when the pictures cannot be loaded; there is no menu switch for them any more.

## Files

- `index.html`, `style.css`: page with one canvas
- `js/util.js`: helpers, input (mouse, touch, keyboard, gamepad), storage – from Aviation General
- `js/data.js`: weapons, unit types, the four armies and their campaign battles
- `js/map.js`: the terrain grid built from features (heights, river, bridges, ford, roads, forests, marsh, villages and houses) and the tutorial scenario
- `js/sim.js`: the simulation – path finding (A* with path shortening), movement and spacing, spotting and line of sight, fog of war, weapons and projectiles, helicopters and FARP, air assault, specials, objectives, end of battle
- `js/campaign.js`: the campaign battles (map features, forces, waves, briefings), the core force, carry-over of survivors
- `js/ai.js`: the computer commander
- `js/audio.js`: the effects (one file, cut by a table), loudness, delay and tone by distance, loops, the music and its mix, the voices (one mp3 per army, cut into calls, played over a radio filter); synthesized weapon sounds (from Aviation General) as a fallback
- `js/assets.js`: loads the Higgsfield atlas and photo map (local first, then CDN) and cuts the sprites out of the atlas (pixels per metre, turret ring, turret pivot, rotor mast)
- `js/draw.js`: photo map or painted terrain, photo sprites or the code-drawn fallback, houses, bridges, wrecks, effects
- `js/env3d.js`: light, sky, haze, clouds, fog of war and the light of explosions for all materials (changes in the shader parts of three.js), the picture finish; `AS.X3`, the context the 3D files share
- `js/flora3d.js`: trees, bushes, grass and wheat
- `js/fx3d.js`: explosions, smoke, fire, tracers, debris, craters and tracks, camera shake
- `js/render3d.js`: the 3D view – terrain from the height grid, houses, bridges, units (3D models or bodies built by code), soldiers, wrecks, which effect belongs to which event, overlays, quality levels, the 3D camera, picking units and ground with the mouse
- `js/hud.js`: the battle display – layout, buttons, icons and map symbols, unit card, minimap, markers, banners, opening titles
- `lib/three.min.js`: three.js r187 (MIT licence) as one classic script, loaded only for the 3D view
- `assets/models/*.glb`: the 3D models (forward +x, real size in metres, nodes `hull`, `turret`, `mast`; `inf_<army>.glb` with the meshes `run`, `kneel` and `prone`; `farp.glb` the fuel truck); `CREDITS.md`: the photos they were built after
- `tools/models/`: the script that builds the German and Russian models (`build.py`, `common.py`) and the measures of every type (`units.json`)
- `assets/tex3d/foliage.webp`: leaves, spruce branches, grass and wheat; `fx.webp`: four flipbooks of 64 pictures (explosion, smoke, dirt, fire; red = light of the sun, green = glow, blue = light of the sky, alpha = cover); `decals.webp`: crater, burn mark, tracks, soft shadow
- `assets/sound/`: `sfx.mp3` (all effects), `loops.mp3`, `music_theme.mp3`, `music_calm.mp3`, `music_fight.mp3`; `assets/ui/keyart.webp`: the title picture; `assets/fonts/`: Rajdhani and Black Ops One (SIL Open Font License)
- `assets/tex3d/detail_a2.webp`, `detail_b2.webp`: the detail of the ground up close, the fine structure of tileable photos of each kind of ground packed into the colour channels (A: meadow, plough, wheat, crop; B: marsh, water, gravel, forest floor)
- `js/db.js`: the database screen
- `assets/units/*.webp`: the 3/4-view pictures of the database, from Aviation General
- `tools/get-assets.sh`, `tools/get-assets.ps1`: copy the pictures into `assets/`
- `js/play.js`: the battle screen – 2D camera, selection, orders, specials, events, 2D drawing, pause menu, result
- `js/tutorial.js`: the coach of the tutorial
- `js/ui.js`: start screen, campaign overview, briefing, help
- `js/main.js`: main loop, scaling, fullscreen, screen wake lock, state machine

## Next steps

- Engineers, mines, bridge layer, bridges that can be blown
- Saving during a battle
