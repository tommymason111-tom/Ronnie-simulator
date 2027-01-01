# THE ASTRO, at Waterside Farm: where KICK ABOUT is played (the owner, 1 January 2027)

**The owner's words:** "I want you to change the name of the pitch to the 'Astro', and it will be held at 'Waterside Farm'. ... directly next to it is a skateboard park ... then there is a square stone motorcycle training pitch also in a smaller cage next to that. Further down is the large car park ... and on the right of that is waterside sports centre. On the left of the Astro there is a long line of tall bushes and trees. ... two small metal huts on the left only big enough for 5/6 people. And also a small cafe on the right (the building)". And: "I want the scale to match exactly".

It's a real place, so it's built to real scale from `docs/kickabout/astro-plan.json` (made by `tools/fives/astroplan.py`, which holds every outline traced off a straight-down picture with a 50 m scale bar; picture of it: `docs/kickabout/astro-plan.jpg`). The reference pictures themselves are the owner's and never go in the repo.

**Metres, in the game's own axes:** 0,0 is the centre spot; +z is the end nearest the car park and the road (north), -z the open fields and the town (south); +x is the skatepark's side (west), -x the trees' (east). Everything that isn't the Astro or the skatepark stands turned 50 degrees against the pitch. Never squeeze, round off or "tidy" a distance: use the numbers.

## What's there, and what it looks like
- **The Astro**: fence 66 x 100 m, tall dark green mesh on posts; full-size white lines 57 x 91 m (ours are 42 x 68, below); green astroturf (short, flat, a faint streak from the brush, seams; NO mown stripes, no long blades). Three grey dugout-sized bays stick out of the fence on the trees' side; a long dark bay behind each goal where the big goals are kept. White portable goals parked here and there. Our six-a-side pitch (`PITCH` in `js/fives/sim.js`: 42 x 68 m, white lines, goals 5 x 2.2 m) is in the middle on the same centre spot, and everything drawn on it comes from `PITCH`.
- **Between it and the skatepark**: a narrow dark path with the fence on one side and a hedge strip on the other, a dark container at the far end.
- **Skatepark**: pale grey concrete slabs, about 15 wooden ramps, red-brown sides (quarter pipes at the far end, spines, fun boxes, rails), one dark box nearest the path.
- **Motorbike training**: 33 x 36 m, smooth blue-grey tarmac with faint tyre circles, its own low green mesh fence, cones.
- **Brick house** beside it: red-brown brick, two small dark slate pitched roofs side by side.
- **Cafe**: single storey, brick and white, flat blue-grey metal roof, a paved yard with picnic tables behind (pitch side), two paths to the car park in front, a bare tree.
- **Two metal huts**: dark blue steel youth shelters with little peaked roofs, open sides, room for five or six, on a curved path across the grass.
- **Waterside Farm Sports Centre**: a big hall, low grey ribbed roof, white panels between dark brick, tall thin windows, orange-red cladding under the eaves; a long low white flat-roofed block along the car park; then white link roofs and a second hall with eight dark solar panels on a white roof; its own cafe at the corner with a lawn.
- **Car park**: sandy pink tarmac, about 200 cars in rows, white arrows, a strip of cars along the centre's wall; cars parked on the grass at the far left; pale bare earth beyond that. The way in: a wide mouth with railings, grass corners, small trees.
- **Main road**: two lanes each side of a hatched middle, a staggered crossing with lights, a bus stop; then dark trees, the golf course, and low wooded hills far off (north).
- **East side**: a long line of tall, grey-green bushes and trees, close to the fence in the middle (about 10 m off). More football pitches on the grass beyond.
- **South**: a path and a ditch curving round, a thicket, open fields with hedge lines, the town's roofs, the estuary and the far hills. **West**: a fenced grass pitch, a running track, and far off the refinery's lights.
- Names allowed on signs: THE ASTRO, WATERSIDE FARM, SPORTS CENTRE, SKATEPARK, CAFE, MOTORBIKE TRAINING. No other business's name, no road name or number, no number plates.

## Settled
- THE CAGE goes everywhere on screen in KICK ABOUT: it's THE ASTRO, and WATERSIDE FARM under it (`cage` stays as the id in code and files). The roofed stand, terraces, turnstiles and lane go with it.
- The crowd stays, the way it'd really be there (this replaced a rope round the pitch): on the RIGHT (+x) a tarmac walkway behind a waist-high rail with a gate in it, and everybody stood along it; on the LEFT the managers' side, a dugout each; at both ENDS only the fence and the bays the big goals are kept in. A few up on the nearest ramps. Low boards with the jokes already written. No stadium.
- The sky is rolled at random for each match and nobody picks it: nine of them off one baking of the light (`MOOD` in `js/levels/cage.js`), golden hour, night and rain finished first.
- Seen from the match: the trees on the left, the skatepark and the centre's roofs on the right, fields and the town ahead, and (behind you, or in the opening) the cafe, huts and car park.
- Limits: `docs/kickabout.md`. What's only seen in the opening goes once the match is on.

## How it's made
- **The ground** (always there): `node tools/cage/build.mjs` (about 35 s; `QUICK=1` is a rough one that must not be committed) writes `assets/cage/cage.bin`, `sun.webp` and the `MADE` line in `js/levels/cage.js`. `plan.mjs` the traced outlines and cars, `astro.mjs` inside the fence, `place.mjs` every building, tree, path and lamp post, `far.mjs` what's past them, `car.mjs`, `shapes.mjs`/`heap.mjs`. Signs, doors and windows are `tools/cage/atlas.py` (run it, then build.mjs). Run build.mjs again after any change to `PITCH`.
- **Up close, for the opening only:** the same run writes `assets/cage/outside.bin` (`js/levels/outside.js`): `outside.mjs` (the cafe's front, the huts, kerbs, tufts of grass, where each car's doors are) and `wayin.mjs` (the way in off the road with its sign, and the centre's front). `fetchOutside()` gets it, `makeOutside(renderer, scene, camera)` gives `show(on)`, `dispose()` and `spots` (`way` a line to come in by, `entrance`, `centre`, `hatch`, `door`, `walks`, `doors`). It lends the parked cars fuller shapes and takes them back. The match never has it. It's drawn in detail within about 24 m of `WAY` (`outside.mjs`): move that line if the camera goes another way.
- **After dark:** nothing is a real light. Each lamp post, window and doorway is painted into the land's light picture (`posts`, `SPILL`) and turned up by the sky's `street`. Anything else drawn out there (people) has to add `cage.street`'s sum, or it's black at night.
- **What holds it:** `tests/cage.test.mjs` (draws, triangles, MB, the goal drawn is the goal played, the close-up file on and off again, the way in and the centre's front).
