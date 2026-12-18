# BEDSIDE MANOR

An isometric hospital management game for the browser in the spirit of Theme Hospital: turn an empty old manor into a cottage hospital, hire a crew of doctors, nurses and handymen and cure the village of Little Mumbling of its very strange ailments.

## The level

**Little Mumbling** – start with $50,000 and a reputation of 300. Within twelve months reach all three goals:

- 130 patients cured
- a reputation of 600
- a bank balance of $110,000

You lose if the bank balance drops below –$10,000, if the reputation falls under 100 after the first month, or if the twelve months run out.

## How to play

- Patients come in through the front door and register at the **reception desk**. Put one in the hall and hire a **receptionist**.
- A doctor in the **GP's Office** finds out what is wrong. If the diagnosis is not certain yet, the patient visits a diagnosis room first (**Examination Room**, **Brain-o-Scope**) and comes back.
- Then the patient needs the right treatment room. No room – no cure, and the patient goes home unhappy.
- **Build a room:** pick it, drag a rectangle inside the building, then click one of its walls for the door. Then put in the room's furniture yourself – the pieces it needs are included in the price and marked in the bar; turn them with R, click a placed piece to move it, buy extras for the room right there, or let *Auto* place the rest. *Done* opens the room, *Cancel* gives it up with all money back.
- **Equip rooms:** plants, benches, bins, radiators, magazine racks, water coolers and fire extinguishers fit in the hall and in rooms. EQUIP ROOMS adds extra furniture to a finished room – see the table below. Furniture you added can be sold again for half its price.
- **Hire staff** in the HIRE STAFF window. New applicants arrive every month; wages are paid daily.
- **Waiting patients** want benches, drinks, plants, magazines, warmth and toilets. Long queues, litter and a missing room make them grumpy; very ill patients can collapse.
- **Staff get tired.** A staff room lets them put their feet up – without one they slow down.
- **Machines** wear out with every treatment. A handyman repairs them (and waters the plants and picks up the litter). A worn machine smokes, a broken one stops.

## Rooms

| Room | Cost | Min. size | Staff | Purpose |
|---|---|---|---|---|
| GP's Office | $2,500 | 4 × 4 | doctor | first visit, diagnosis |
| Examination Room | $2,000 | 4 × 4 | doctor | better diagnosis |
| Brain-o-Scope | $6,000 | 5 × 5 | doctor | much better diagnosis |
| Pharmacy | $3,500 | 4 × 4 | nurse | Polka Pox, Echo Ears, Jelly Knees, Static Hair |
| Psychiatry | $4,000 | 5 × 4 | doctor (psychiatrist) | Disco Fever, Mirror Mania |
| Sunlamp Studio | $5,000 | 5 × 5 | doctor | Personal Raincloud |
| Snoot Shrinker | $6,500 | 5 × 5 | doctor | Bulb Nose |
| Toilets | $1,500 | 3 × 4 | – | for everybody |
| Staff Room | $2,000 | 4 × 4 | – | tired staff rest here |

## Room equipment

| Item | Cost | For | Effect (counts up to twice per room) |
|---|---|---|---|
| Filing Cabinet | $150 | GP, examination, brain-o-scope, psychiatry | treatments a little faster |
| Bookshelf | $120 | GP, examination, brain-o-scope, psychiatry, staff room | diagnoses a little more certain |
| Privacy Screen | $90 | GP, examination, brain-o-scope, pharmacy, toilets | patients feel more at ease |
| Wash Basin | $200 | treatment and diagnosis rooms | treatments succeed a little more often |
| Medicine Cabinet | $250 | pharmacy, GP | treatments succeed a little more often |
| Armchair | $200 | staff room, psychiatry | one more seat for tired staff |
| Sofa | $350 | staff room | two more seats for tired staff |
| Table & Chairs | $180 | staff room | staff recover a little faster |
| Coffee Bar | $300 | staff room | staff recover faster |
| Toilet Cubicle | $300 | toilets | one more cubicle, shorter queues |
| Hand Basin | $150 | toilets | patients leave a little happier |

## Ailments

Word of the new hospital gets round slowly: only a few patients come in the first weeks, and the stranger ailments – the ones that need special rooms – only turn up later in the year.

| Ailment | Symptom | Cure |
|---|---|---|
| Personal Raincloud | a small, very personal rain cloud follows the patient | Sunlamp Studio |
| Bulb Nose | a glowing nose the size of a pear | Snoot Shrinker |
| Polka Pox | bright green polka dots, not contagious, just loud | Pharmacy |
| Echo Ears | everything is heard twice | Pharmacy |
| Jelly Knees | knees wobble like a pudding on a train | Pharmacy |
| Static Hair | hair on end, crackling | Pharmacy |
| Disco Fever | cannot stop dancing | Psychiatry |
| Mirror Mania | cannot stop looking at the mirror | Psychiatry |

## Controls

| Input | Action |
|---|---|
| Left click | build, select people, rooms and objects |
| Left drag | draw a room |
| Right drag, W A S D, arrows | move the view |
| Wheel, Q / E | zoom |
| Right click / Esc | cancel the tool |
| R | turn an object |
| Space, 1 2 3 | pause, game speed |
| F5 | save the game |

*Continue* in the title menu loads the saved hospital.

## Running it locally

Open `index.html` in a browser, or serve the folder with any small web server (for example `python3 -m http.server` and then `http://localhost:8000`).

## Technology

Plain JavaScript and one canvas, no libraries. Floors, walls, furniture and people share one 2:1 isometric projection; walls in front of a room are cut down so you can look inside. People walk with an eight-frame cycle and sit exactly on the painted seats of benches, sofas and chairs. Patients find their way with distance fields that are only recalculated when you build. Music and sound effects are synthesized with the Web Audio API; the four ward songs play one after another and each runs through intro, verse, chorus, bridge, breaks, improvised solos (new on every pass) and a key change; the hospital announcements run through a loudspeaker filter.

License: CC-BY-SA 3.0 – wagiminator.github.io
