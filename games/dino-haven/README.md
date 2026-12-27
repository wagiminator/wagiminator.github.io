# DINO HAVEN

An isometric park management game for the browser: build dinosaur parks on tropical islands, breed 24 prehistoric species and keep thousands of guests happy – and alive.

## Modes

- **Campaign:** eight islands, each with its own goals (rating, species, guests, park value, money or income) and twelve months to reach them. Every island brings new animals and buildings; complete one to open the next.
- **Sandbox:** every animal and building on a normal, large or huge island without a time limit. Choose the starting money (up to unlimited) and whether dinosaurs break out, carnivores hunt, all species have full DNA and monthly costs are charged.
- **Almanac:** a page for each of the 24 species with a painting, real data (when and where it lived, length, weight, food, who named it), what is known about it and its size next to a person. It opens from the title menu, the pause menu, the DNA lab and the panel of every animal.
- **Saving:** the campaign and the sandbox each have their own save slot. The game saves automatically at the end of every month; press F5 or use the pause menu to save at any time. *Continue* in the title menu picks up the last game.

## The islands

| Island | New animals | New buildings |
|---|---|---|
| 1 Isla Primera | Gallimimus, Triceratops, Stegosaurus, Iguanodon | paths, wooden fences, plant feeder, hatchery, research lab, ranger station, burger grill, drinks hut, restrooms, viewing platform, bench & bin, plants |
| 2 Fern Cove | Parasaurolophus, Ankylosaurus, Pachycephalosaurus | ice cream stand, playground, vet clinic |
| 3 Raptor Ridge | Dilophosaurus, Velociraptor, Carnotaurus | steel fence, meat feeder, souvenir shop, fountain |
| 4 Permian Point | Moschops, Dimetrodon, Scutosaurus, Estemmenosuchus, Gorgonopsid | fossil exhibition |
| 5 Long Neck Lagoon | Brachiosaurus, Diplodocus, Amargasaurus | jungle restaurant, petting zoo |
| 6 Sail Fin Delta | Spinosaurus, Deinocheirus, Allosaurus | adventure village, T. rex statue |
| 7 Tyrant Peak | Tyrannosaurus, Therizinosaurus | – |
| 8 Dino Haven | Giganotosaurus | – |

## How to play

- Guests arrive by ferry and walk through the entrance gate. Lay **paths** from the gate – guests only walk on paths, and shops and attractions must touch one.
- Close a ring of **fences** to make an enclosure. Dig **water** inside and add the right **feeder**. Each feeder holds 12 meals.
- **DNA:** a species can be hatched in the **hatchery** once its genome is at least 50% complete. The **research lab** sends fossil expeditions (+16–30% DNA, three days; two labs make them faster). Newly unlocked species of the current island start at 0%.
- Every animal wants food, water, space, the right amount of plant cover and a herd of the right size; herbivores hate predators and Spinosaurus and Deinocheirus want lots of water. Trees and plants inside an enclosure raise its cover at once. Unhappy, hungry or sick animals attack the fences.
- **Staff** (hired at the ranger station or the vet clinic, paid monthly): **rangers** refill empty feeders and repair damaged fences, **cleaners** pick up litter, **vets** cure sick animals, **security** darts escaped dinosaurs.
- **Guests** need food, drinks and restrooms and visit each attraction once: viewing platform, hatchery tour, playground (children love it), souvenir shop, fossil exhibition, petting zoo and adventure village. Litter, storms and dangerous animals spoil their mood; benches, fountains, statues and plants cheer them up. They stroll through the whole park and prefer places with few other guests and animals they have not seen yet.
- **Events:** tropical storms cut the power of steel fences and damage fences, a dinosaur can fall ill, a travel writer visits the park (a great rating brings a bonus) and wealthy donors support popular parks.
- When a dinosaur escapes, guests flee to the ferry. Shoot it with the **tranquilizer** (each dart costs $100) or let security do it; rangers bring it back once the enclosure is closed again.
- Overlays (**V** or the VIEW button): fence condition, animal comfort per enclosure, guest happiness.
- Score at the end of an island: money, half the park value, 10,000 points per star, 10 points per guest and 5,000 points for every month to spare.

## Controls

| Input | Action |
|---|---|
| Left click / drag | build, select, lay rows of paths and fences |
| Right drag, W A S D, arrows | move the view |
| Wheel, Q / E | zoom |
| Right click / Esc | cancel the tool |
| Space, 1 2 3 | pause, game speed |
| R | turn a building |
| T / X | tranquilizer / demolish |
| V | overlay |
| F5 | save the game |
| F / M | fullscreen / mute |

## Technology

Plain JavaScript and one canvas, no libraries. The water is drawn live (depth gradient, moving highlights, waves rolling onto the beach, wet sand). The ground is drawn once into a cached layer from seamless textures and only the changed part is redrawn when you build. Buildings, plants, animals and people share one 2:1 isometric projection; every sprite has a measured ground point, so animals stand on their shadows. Animals, guests and staff have walk cycles in front and back view and face the way they go. Rain, lightning and the evening light are drawn over the scene. Sound effects are synthesized with the Web Audio API.

### Music

A film orchestra plays live in the browser: strings, brass, woodwinds, harp, choir, organ and percussion from short samples, up to 88 voices at once. The pieces are notes, not recordings, so all of the music together with the orchestra is a download of 2.7 MB. A worker renders it ahead in blocks of half a second (WebAssembly, about 3% of one core on a desktop computer), so it runs evenly while the game is busy and can change at any moment.

Everything grows from the tune of the title:

- **Title:** the tune in full, for the whole orchestra.
- **In the park:** 13 quiet parts, 13 minutes until they come round again – the tune in major, as a waltz, on tiptoe, under the stars, and the four older park songs in between. Every game starts with the part after the last one heard.
- **Tropical storm** and **escaped dinosaur:** a dramatic piece each, from the first moment on. When the danger is over, a short all-clear leads back to the park.
- **Island complete** and **island closed** have their own music.

`source/haven.py` writes the pieces, `source/build.sh` packs them with the samples and the sound generator into `music/orchestra.js`. Samples: Versilian Studios Chamber Orchestra 2 Community Edition and Versilian Community Sample Library (both CC0); decoder: stb_vorbis (public domain / MIT).

License: CC-BY-SA 3.0 – wagiminator.github.io
