# DEEP TIME HUNTER

A first-person hunting game in the deep past, for the browser. You are a newly licensed hunter of *Tempora Expeditions*, an agency that sends its clients back millions of years. Take assignments in the lodge, earn money, buy weapons and equipment, and work your way up from apprentice to Master of Time.

This build contains the lodge and the first reserve: **Hell Creek**, 66 million years ago, with Edmontosaurus, Triceratops, Pachycephalosaurus, Ankylosaurus and Tyrannosaurus.

## Start

The game must be served by a web server (it loads models, textures and sounds), for example:

    python3 -m http.server 8000

(if port 8000 is taken, use another number such as 8123) then open http://localhost:8000/ in a current browser (Chrome, Edge, Firefox or Safari). A graphics card is strongly recommended. Press Esc in the lodge for the menu: three graphics levels, a render resolution (Auto, 50–100 %) and a target frame rate. With *Auto* the game lowers or raises the resolution by itself to hold the target frame rate.

The title screen shows the loading progress; click to enter the lodge. The button in its top right corner, the menu (*Screen*) or Alt + Enter switch fullscreen on and off; the choice is remembered for the next start. Progress is saved in the browser automatically. The menu in the lodge exports the save to a file and imports it again.

## The lodge

Walk around with W A S D and the mouse, look at a station and press E or click – or use the sticks and the A button of a gamepad.

| Station | Use |
|---|---|
| Map table | assignments, free hunt, eras and licences |
| Armoury | buy weapons and equipment, choose what you carry (the backpack limits the weight) |
| Radio | messages from the agency – new contracts and discoveries |
| Archive | records of the animals; they fill as you see, photograph, sample and take them |
| Trophy hall | your trophies, records and photographs; the latest six stand as bronzes on the pedestals |
| Time chamber | the jump into the past |

## Assignments

Ten contracts lead through Hell Creek: photographing a herd, clean kills, stalking unnoticed, a trophy bull of a minimum size, a long shot, darting an animal and taking a tissue sample, and finally the Tyrannosaurus. Every three finished contracts the scanner discovers another species.

- Only the animal the assignment names may be killed. Anything else costs a fine and a time paradox point – unless it attacked you.
- When the job is done, walk back to the **time anchor** (the blue light, marked on the compass and the map) and press E. An anchor beacon calls it to where you stand – it takes 60 seconds, and its hum draws attention.
- Stars: ★ done, ★★ clean work (no misses, nothing wounded and left, or unnoticed for photo and stalking jobs), ★★★ also within the par time. Stars raise the pay and your rank; the rank unlocks weapons.
- Pay: the contract, a star bonus, a trophy premium by size and hit zone, and a bonus for every new archive entry. Repeated contracts pay half. Being rescued from death or an emergency recall costs money.

**Free hunt:** choose the animals, their number and the time of day and hunt without assignment, money or fines. The sandbox opens every animal, weapon and piece of equipment.

## Controls

| Action | Keyboard and mouse | Gamepad |
|---|---|---|
| Look | mouse | right stick |
| Walk | W A S D | left stick (halfway: slowly) |
| Run (loud) | Shift | click the left stick (ends when you stop) |
| Crouch (quiet, harder to see) | C (hold) | B (on and off) |
| Fire, take a picture | left button | RT |
| Aim: scope, open sights, red dot or viewfinder | right button (hold) | LT (hold) |
| Zoom of the camera | wheel | D-pad up and down while aiming |
| Choose a weapon | 1–4 · Q · wheel | RB |
| Reload | R | X |
| Binoculars with range finder (the best scanner also measures the size) | B (hold) | LB (hold) |
| Time anchor, take a sample from a sleeping animal (hold), lodge stations | E | A |
| Animal call | T | Y |
| Tree stand · signal flare | G · X | D-pad left · right |
| Medical kit · anchor beacon | H · Z | D-pad up · down |
| Map · menu | M · Esc | View · Menu (Back · Start) |
| Frames per second · fullscreen | F · Alt + Enter | – |

Gamepads with the standard layout work without any setup: just press a button. The texts on the screen then name the buttons (PlayStation pads show their own symbols), and the mouse is not needed any more. In the menus the D-pad or the left stick moves the frame, A selects, B goes back, LB and RB change the tab and the right stick scrolls. The speed of the stick, inverted up and down and the rumble are set in the menu. While you aim, the view turns a little slower as it passes over an animal. Browsers may keep the sound off until the page has been clicked once or a key has been pressed.

## Weapons and equipment

- **.375 Bolt-action Rifle** – the agency's rifle with a scope.
- **.577 Double Rifle** – two heavy, fast shots with open sights, for dangerous animals at close range.
- **Dart Rifle** – quiet CO₂ darts for sleeping animals and samples, sighted in at 30 m. Darts fly slowly: hold higher beyond 40 m and lead moving animals. Every hit shows the dose; big animals need several darts and go down a few seconds after the last one. Too many darts kill.
- **Wildlife Camera** – for photo assignments.
- Rangefinder binoculars, chronoscanner (three levels), camouflage suit, cover scent, animal calls, a portable tree stand, signal flares that drive predators off, medical kits, anchor beacons and a bigger backpack.

## How it plays

- The reserve is about 1.2 × 1.2 km: a winding river, a lake, hills, fern meadows, Araucaria and podocarp forests, cycads, tree ferns and horsetails, boulders and fallen trunks.
- Animals notice you by sight, hearing and smell. Plants, rocks and hills hide you; crouching, standing still and camouflage make you harder to see. Animals downwind smell you – watch the wind indicator under the compass.
- Edmontosaurus flee and run on their hind legs. Triceratops and Pachycephalosaurus defend themselves when wounded or cornered. Ankylosaurus stands and swings its tail club; its back armour stops most bullets. The Tyrannosaurus hunts you.
- Bullets fly on a curved path; hold over at long range. Hits are scored by zone: head, heart and lungs, body or legs.

## Technology

- three.js (WebGL 2), bundled into `js/game.js` with esbuild. The lodge is its own 3D scene.
- Terrain from a height field with blended ground textures, live water, sky with sun and fog, shadows, instanced plants that sway in the wind.
- Every animal has a skeleton built in Blender (scripts in `source/blender/`), with joint heights and bone lengths taken from published skeletons. A foot solver keeps the feet planted, lifts the heel before the toes push off and derives the body height from the leg length. Clips per species: idle, walk, run, grazing or alert, attack and two deaths.
- Sounds play in 3D with a reverb for distance; footsteps are synthesized. Two music pieces – a calm theme in the lodge and a quiet, tense score in the reserve – loop seamlessly and cross-fade. The music steps back while an animal is hunting you. The menu has its own music volume.

## Files

- `index.html`, `style.css`, `js/game.js`
- `assets/models/` – the animals (skinned and animated), rifles, rocks and logs (glTF)
- `assets/tex/`, `assets/lodge/` – textures
- `assets/sfx/` – sounds and music
- `source/` – game source and the Blender scripts

License: CC-BY-SA 3.0 – wagiminator.github.io
