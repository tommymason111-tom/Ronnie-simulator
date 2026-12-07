# Lewis's property (place `garden`): the AAA overhaul

The owner's brief (AAA_Map_Overhaul.md, §2–§3, §6–§18) for Lewis's house, garden, shed, summer house, garage and loo.
Branch `aaa-lewis`, released onto `claude/ronnie-webxr-quest-x7q4x5` as 2.31.272. Lewis is a real
friend of the owner: the layout, sizes and the relation between the buildings are kept; nothing personal was added
(no house number, street, documents or names on anything).

Earlier remodel parts 1–3 (2.31.163–2.31.201, `docs/remodel/garden.md`) had already brought all 164 checklist rows
(house shell, kitchen, living room, hall, garage, loo, patio, fences, beds, cabin furniture) to detail 5. This pass
went after what was still weakest when looked at from a player's eyes on an upright phone, in the headset and on a PC:
the shed (a closed box you couldn't enter), the summer house's walls and floor (flat colour bands), the stepping
stones (grey discs), the garage and loo floors (plain), the saturated lawn, the plastic chair, the loungers' towels,
and words that didn't fit their signs.

## What changed

### The shed: rebuilt as a walk-in shed (`js/levels/gardenfit7.js`, new)
Same footprint, place and use (storage behind the garage, door facing the summer house). Before: a closed sage box
with a felt lid; you couldn't open or enter it. Now built the way a UK apex shiplap shed is:
- **Shell** (`shedShell`): 15 courses of shiplap per wall, each board its own tone, the paint faded on the sunny
  faces, green and soil-splashed along the foot, raw spruce inside with its joint lines; the 2x2 frame inside (sole
  and top plates, studs, noggins, the window and door openings, cripples, corner and gable studs, a king post);
  tongue-and-groove floorboards across (each its own tone, a trodden path in from the door, dust along the walls);
  corner trims, door facings and threshold, a four-pane window with its sill.
- **Roof**: roof boards on a ridge board, rafters and the gables' rafters, mineral felt in two laps and a ridge cap,
  nailed, turned down over the eaves, bargeboards and a finial.
- **Door** (`shedDoor`): ledged and braced, hung on T-hinges, propped open past square with a brick; hasp and an open
  padlock on its staple.
- **Inside** (`shedStore`), organised the way a real one is (big things against walls, long tools hung by their heads,
  small things on shelves, everyday things by the door, the oldest boxes in the far corner, storage under the bench):
  a potting bench under the window (a seed tray with seedlings, pots, a trowel and hand fork, twine, gloves, a jar of
  screws, secateurs, a mug and its tea ring); under it a toolbox, a stack of clay pots and a folded sack, and a bag of
  compost on the floor (a picture on it, no name); by the door a spade, a fork and the yard broom leant in the corner;
  on the east wall a rail of hooks with a fan rake, hoe and rake hung by their heads, the hose coiled on its hanger
  (screwed to a noggin between the studs) with its gun, the extension reel on a hook, a petrol can and a tub of lawn
  feed under them; on the back wall two shelves on gallows brackets (tins, tubs and jars below, older things up top),
  boxes and a bucket of old brushes on the floor; canes laid across the collars, a battery light under the ridge with
  its pull cord, cobwebs in the corners, dust and soil. The light inside is baked from the door, the window and the
  lamp (`inLight`).
- **Yard** (`shedYard`): a slab at the door, long grass along its foot. The wheelbarrow that stood where the door now
  opens is parked by the summer house instead.
- One draw: everything merges into the level's furniture mesh (only the window glass is its own sheet).

### The summer house: boards inside and out (`js/levels/gardenfit8.js`, new)
- Inside walls, ceiling and gables: `pineBoards`, planed pine boards (V-grooves, butt joints with an inserted board,
  knots, heartwood, cathedral grain); outside: `logLap`, rounded log-lap with its shadow line, weathering and rain
  streaks. `boardUVs` lays both in world space, so boards run on past the windows and doors and meet from wall to
  wall at the same course (before, each box had its own UVs and the bands jumped at every opening). The floor uses
  the same boards.

### The garden
- **Stepping stones** (`steppingStone`, gardenfit7.js): each a cast, riven stone with an uneven outline, chipped
  arrises, a slight crown, grit and ridges on the top, a trodden paler middle, lichen spots and algae, soil on its
  sides; set just proud of the lawn, and `room.floorAt` steps you up onto them (`STONE_TOP`).
- **Fallen leaves** (`fallenLeaves`): curled willow leaves under the willow, a few broad leaves on the patio and at the
  shed's corner, each resting on the ground (never on anything solid).
- **Lawn** softened from a saturated green (the brief: no saturated colours); grass tufts to match.
- **Plastic garden chair** (gardenfit.js `plasticChair`) rebuilt: dished seat with a lip and a waterfall front, ribs
  underneath, tube legs with feet, arms rolling into the front legs, a bent top rail and four bent slats.
- **Sun loungers' towels** (gardenprops.js `loungerTowel`): one soft cloth each, lying on the slats, bridging the
  crease, rippled, a corner turned up, banded with a hem and a fringe (before: rigid striped boxes, one strip hanging
  down through the seat).

### Garage and loo
- Concrete floors poured in bays (`concreteBays`, the patio's builder): joints, cracks and stains.

### The summer house: windows by the doors, the doors, bin bags, less litter (the owner's requests)
- **Windows either side of the doors**: two more on the front, matching the others (frame, glazing and top light,
  sill; the same inside and out), cut through the log-lap and the pine boards, nothing standing across them inside.
  The floodlight moved along to clear the right-hand one.
- **The doors** (`cabinDoors`, gardenfit4.js) now stand open square instead of folded flat back, so you see them edge
  on from the garden and from inside; each leaf is glazed through (see-through glass, stiles and rails through the
  leaf's thickness, beads, a fielded panel, handles and keyhole on both faces, the hinges outside, a bolt on one).
- **The plinth** no longer stands 2cm into the rooms as a grey ledge over the skirting.
- **Bin bags** (`rubbishBag`, gardenfit8.js): two full black bags (they replace the two old ones), one stuffed in the
  lounge's front corner by the partition, a smaller one in the spare room's far corner. (By the doors, the first one
  shut the squad and the fake players out of the whole summer house: the way in from the doors runs along the front
  wall, round the coffee table. The map audit caught it.) Each is seeded and lumpy: a box, cans and bottles pressing against the plastic, crinkles,
  a slumped foot, folds gathered into a knotted neck with two ears flopped over; soft glossy black (one Standard
  mesh for both, roughness 0.3, the room's reflections). Each is a blocker. The ears' top sheets face up and their
  undersides down (each seen from its own side), and the bunched plastic over the knot is closed.
- **Less litter**: about 70% kept in the open and 90% along the walls (it was all of it), none on the bags, the
  doorway or the walk lines round the rug; the row of empties moved off the partition (it stood in it). The row of
  cans on the spare room's window now stands on its window board (it was half inside the wall under it), the litter on
  the sofa stays on its seat cushions, clear of the arms, the back cushions, the pillows and the throw (a can was in
  the throw; the pizza box on that end now sits on the throw), and the cans on the coffee table stand on its top (they
  were 2cm into it). No strewn piece lands in another one any more (a can half into a pizza box): each one's footprint
  is checked against those already down at its height, and one that would overlap is left out.
- **The doors' hinges** clear the wall (their knuckles were 1cm into the log-lap); the pins' caps are closed.

### The kitchen (the owner's request, from a photo of the game)
- **Walls** (`plasterWalls`, gardenfit9.js): every painted wall in the house (the skins keep their roller laps,
  shaded corners, scuffs and handprints) is now one mesh with a plaster picture and normal map: a fine roller
  stipple, the roller's nap and a slight waviness, tiling every 0.8m (surface.js `reliefFromMaps` hands it the
  normal map, as for every other picture; not on the low build tier).
- **The glass alcove** (`glassAlcove`): beside the fridge (right of it, as you face it) the dining wall is built out
  16cm and a 60 x 104cm alcove is let into it, 24cm deep (back into the wall; its back is the dining room's side, so
  nothing changes in there). Navy lining, an oak sill with a rounded nose, three oak shelves on battens, an LED strip
  in an aluminium channel under each shelf and the head (one glowing draw; their light is baked into the lining and
  shelves, brightest under each strip, with soft glows). Lewy's pub glasses stand in two rows a shelf, the shorter
  ones in front in the gaps: Guinness pints and halves (gold harp, cream wordmark), Carling, Heineken and Peroni
  pints, Newcastle Brown and Foster's halves, Stella Artois chalices, Jack Daniel's tumblers and dimpled tankards
  (thumbprint dimples pressed into the barrel, a thick D handle). Every glass has a real wall (outside, a rounded
  lip, inside) and a thick base.
- **Glass without transmission** (a transmission pass draws the scene again: too costly on phones and the Quest):
  one Standard material (roughness 0.05, the room's reflections from quality.js) with its own blend: clear in the
  middle and more solid towards the edges (Fresnel), the reflections added over the top pre-multiplied (not dimmed
  by the glass's opacity), the thick bases greener, each glass drawn inside first so it blends back to front. Each
  brand is printed from one 1024 x 512 atlas (8 prints), chosen per glass, its width round the glass kept in step
  with the glass's height. One instanced draw per shape: 6 draws for 32 glasses, ~64k triangles, no shadows. Food
  thrown in lands on top of the glasses (a landing box over each row, as on the shop's shelves).
- **The calendar** (`wallCalendar`) replaces the red-framed poster nobody could read: spiral-bound on a nail, a
  picture of the Lakes, JUNE (it starts on a Monday), BINS every Thursday, GYM struck out every Monday, BBQ!! on the
  20th, PAYDAY ringed on the 26th, and along the bottom "LEWY: GYM 6AM EVERY MONDAY (LIES)".
- **Framed prints** (`framedPrints`): THE FULL ENGLISH (a fry-up, SERVED ALL DAY) by the fridge and Live Laugh LARD
  by the back door, in moulded frames with mounts and glass (one draw for the pictures, one for the glass).
- **Sockets and switches**: a fridge spur with its red light, a double socket low on the build-out, and a socket on a
  new piece of tiled splashback by the back door (chrome trim, like the others).
- **Skirting and coving** round the build-out, mitred round its outer corners and cut back into the inner ones
  (`trimM`; the house's other runs butt). The HOME sign hangs over the alcove now.

### Signs (§10)
- New test `tests/signfit.test.mjs`: every line of text a place paints on a picture is checked where it's drawn, on
  an upright phone: clipped letters, squashed lettering (maxWidth under 85%), lines `fitText` couldn't fit
  (`js/textures.js` now reports them), words split across two lines, and lines drawn over each other.
- Fixed: "PLAY PING PONG" ran off its button (`js/playbutton.js` now shrinks a long label to fit).

## Research
- UK apex shiplap sheds (retailers' specifications for 7x5 and 7x7 ft sheds): 12mm shiplap on 28–45mm framing,
  tongue-and-groove floor on bearers, mineral felt over roof boards, ledged and braced doors on T-hinges, one fixed
  window on the long side. Used for the shed's sizes, framing and roof.
- UK log cabins / summer houses: 19–44mm interlocking log boards, tongue-and-groove floors and ceilings, the
  log-lap profile on the outside. Used for the summer house's boards.
- Pub glassware (retailers' specification sheets and dimensions.com's drawings): a 20oz nonic pint is about 152mm
  tall, 86–89mm across its bulge, 83–86mm at the rim; a dimpled pint tankard about 120–125mm tall and 95mm across
  (135–140mm with the handle); a Guinness Gravity pint about 165mm tall. Used for the glasses' profiles and sizes.
- Under-shelf LED lighting (UK retailers' aluminium profiles): a 16–17mm aluminium channel taking a strip up to 12mm
  wide behind a clip-in opal diffuser. Used for the alcove's strips.

## Defects corrected
Found by looking, by the map audit (`tests/mapaudit.test.mjs`) or by walking, and fixed:
- The first new bin bag, by the doors, shut the squad and the fake players out of the whole summer house (their way
  in runs along the front wall): moved to the front corner by the partition.
- Cans half inside the spare room's wall under its window; litter in the sofa's arms, back cushions and throw; cans
  2cm into the coffee table; strewn litter inside other litter. All now on top of what holds them.
- The door hinges' knuckles 1cm into the log-lap; the plinth standing 2cm into the rooms as a grey ledge.
- The bin bags' ears faced the wrong way (from above you saw through them).
- Kitchen: the tankards' inside and outside didn't meet at the rim (each glass is now one closed piece); the prints
  flickered into their mounts (now 2mm in front); the alcove's sill and shelves had nothing for food to land on.
- The litter draws its random numbers as before, so everything placed after it (the twigs over the trellis) stays
  where it was (three twigs had ended up floating).
- "PLAY PING PONG" ran off its button.

## Collision and gameplay
- The shed: walls, gables, roof and shelves are solid (colliders and blockers per piece); the doorway is open (0.72m
  wide, 1.89m clear); its floor is `room.floorAt` (you walk up onto its boards); food landing on its roof rests on the
  felt (16 steps under the felt, within 2cm of it).
- Stepping stones: walkable, you step up onto their tops.
- The summer house: the open door leaves are blockers with slim margins (the doorway stays 1.6m clear); each bin bag
  is a blocker the size of the bag; no litter lands on the bags, in the doorway or on the walk lines.
- The kitchen: the build-out is solid (colliders on its columns and panels, a blocker over its footprint); the
  alcove's sill and shelves are colliders, so food thrown in lands on them; the build-out stands 16cm proud, clear
  of the dining room door, and the ways through that door and along that wall stay open (walked: see Tests).
- The map audit for `garden`: 0 failing, 0 known (see Tests).

## Performance
Measured on an upright phone (390 x 844, iPhone user agent, headless Chromium with SwiftShader), the same 16 views
before (2.31.259, as released) and after: 8 directions from the start, the lawn, inside the summer house, the house,
the garage, the shed, the kitchen (towards the fridge), close on the alcove and the summer house's front. Draw calls
and triangles count the shadow pass too.

| | before | after |
|---|---|---|
| meshes in the scene (instanced) | 291 (43) | 274–276 (47–49) |
| triangles in the scene | 2.42M | 2.60M (+178k; the glasses 64k) |
| sun shadow casters | 122 | 120 |
| shader programs | 121 | 129 |
| graphics memory peak (textures, buffers) | 373MB (217, 157) | 388–394MB (233, 155–161) |
| draw calls a view: mean (most) | 215 (281) | 200–212 (278) |
| triangles a view: mean | 3.74M | 3.54–3.91M |
| the kitchen view: draw calls | 230 | 239 |
| close on the alcove: draw calls | 221 | 220 |

Overall the scene has fewer meshes and about as many draws a view; the kitchen view gains 9 (the glasses, the
plaster, the LED strips, the prints). The glasses cost 6 draws and no shadows; the alcove's light is painted in, not lit. Things flat on a wall or covered by something that
casts (the plaster, the calendar, the prints, the LED strips) cast no shadow of their own (`userData.noCast`). Load,
render and physics times under SwiftShader on a shared machine swing too much to compare (load 56s before, 43–67s
after on two runs).

## Tests
Run on the release candidate one at a time, on a shared machine (load 10–28); then again on 2.31.272 itself, after
rebasing onto 2.31.271: lint, the garden audit's fit and probe checks (0 failing, 0 known), `places` for Lewis's
(passed), and the kitchen and the summer house looked at again (unchanged).
- `lint`: passed.
- `mapaudit` (`PLACE=garden`, everything: the fit and probe checks, the rooms' and the grid's pictures on a phone and a
  1280 x 720 window, the IWER headset's views): 0 failing, 0 known, 113 allowed (as before: the butterflies, the
  potted shrubs' flowers, the incinerator's straw...).
- `signfit`: Lewis's 336 lines and La Grande Portion's 209 (on 2.31.272), nothing clipped, squeezed, split or
  overlapping. The pub
  (" GLASS WASHER" and the radio's FM scale run off their pictures; three crisp lids squeezed to 75–80%) and Lidl (six
  shelf labels clipped, CHOC SPREAD, SHOWER GEL, CONDITIONER; two bakery tags and a magazine squeezed) fail on their
  own words, left to their maps. The test no longer counts a TV's next frame as drawn over the last one, or the part
  of a line the code crops away itself (the pub's TV gave 336 false finds).
- `places`: passed. `squadload`: passed.
- `perf`: passed (Lewis's: 164 draws, budget 230; 121 sun shadow casters, budget 145; 124 shadow-map draws, budget
  150). `perfsnd` (Search & Destroy at Lidl, the processor slowed 4x) failed on frame time (108ms median, budget 75)
  under the machine's load; it doesn't touch this map.
- `gpumem` (Search & Destroy loading the pub) failed: 400MB peak here, and on the live branch without these changes
  381MB with its textures over budget too (274MB, budget 270). The pub's load runs none of this map's code; the swing is
  how many bots it catches drawn.
- `vr`: the headset tests are skipped while VR is off in `js/config.js`; `vroff` passed. The garden in the headset was
  checked by the map audit's headset views.
- `memsweep`: the quick part passed (Lewis's Search & Destroy solo, 525–561MB of its 1100MB budget; on the first two
  runs the pub's 12-player Prop Hunt round got no memory samples while the machine was loaded, then passed, as it does
  on the live branch); the squad part passed (Lewis's with the whole squad, 654MB of 1100MB).
- By hand: a scripted walk through the kitchen past the alcove and in and out of the summer house (nothing to get
  stuck on); the walkable grid checked round the bin bags and the door leaves (every room reachable). The audit's own
  walking checks (stuck, paths, reach, walkthrough) cover the rest, the shed included.

## Screenshots
Before (2.31.259) and after, the same camera, on an upright phone (`docs/maps/garden/`):
- `kitchen_fridge.jpg`: the fridge view: the red-framed poster gone; the calendar, the glass alcove, HOME over it.
- `kitchen_alcove.jpg`: close on the alcove: Guinness pints, Carling, Heineken and Peroni, Newcastle and Foster's
  halves, Stella chalices, dimpled tankards.
- `kitchen_calendar.jpg`: the poster nobody could read, and the calendar.
- `kitchen_print.jpg`: THE FULL ENGLISH by the fridge, and the fridge's spur.
- `cabin_front.jpg`: the summer house: windows either side of the doors, the doors open square.
- `cabin_inside.jpg`: from inside: the new windows either side of the doorway, less litter.
- `cabin_corner.jpg`: the lounge's front corner: the new bin bag (the old two were there), the new window, the
  plinth's grey ledge gone.
- `cabin_floor.jpg`: the lounge floor from above: less litter.
- `shed.jpg`: the shed, outside and in (it was a closed box).
Also checked in the headset (IWER) and in a 1280 x 720 window: the kitchen, the alcove, the summer house in and out.

## Not done / limits
- The glass doesn't refract: a transmission pass draws the scene a second time, too costly on phones and the Quest.
  The glasses are see-through with brighter edges and reflections, but what stands behind them isn't bent. Their
  reflections are the game's shared studio picture (quality.js), not the kitchen itself.
- The alcove's LEDs are not real lights (a light each would cost every pixel in the room): their light is painted
  into the lining and the shelves, with soft glows. The glasses are lit by the room's lights.
- The walls' relief is off on the low build tier, like every other picture's relief (`reliefFromMaps`); the plaster
  picture itself stays.
- The calendar always shows June.
- The bin bags and the glasses are scenery: you can't pick them up or knock them over.
- Checked in headless Chromium only (an upright phone with touch, the IWER headset, a 1280 x 720 window), never on
  a real phone or Quest.
