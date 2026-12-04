# Remodel: Lewis's house and garden (place `garden`)

Every item the map builds, one line each, with its builder (file: function / block), its detail rating before and
now, and its status. This file is how the remodel survives a restart: update it as each item lands, commit with it.

**Detail rating (1–5)** (the same scale as `docs/remodel/pub.md`):
1. raw boxes / cylinders, one flat colour each;
2. a few sub-parts, flat colours;
3. proper sub-parts and some shaping (turned, rounded), but flat colours or raw edges;
4. real proportions, rounded / bevelled edges, all the sub-parts, a real material (grain, weave, pebble, brushing,
   shine, relief);
5. 4 plus the fine detail: joints, welts, buttons, mouldings, hardware, wear.

**Target: 5 for every item** (the owner, 2026-12-04: no item plainer than the most detailed thing on the map). The
map's most detailed things before the remodel: the dining / cabin chairs (kit.js `Kit.chair`, remodelled for the pub
at 2.31.142) and the parked car out the front (carpark.js `car`, 2.31.150), both 5. Walls, floors, trims, the garden
and the street count too. Food (the fridge's grabbable spawns, the cabin's mess is clutter.js, see below) belongs to
the food remodel. Signs, labels, posters, photos and screens (kit.js `label`, canvas pictures) are flat prints:
skipped, as in the pub and the shop. The sky, the clouds and the foliage cards (willow, climbers, shrubs: painted
leaf cards) are pictures too.

Builders: `js/levels/garden.js` (house, patio, garden, garage shell, loo, shed, cabin), `js/levels/gardenfit.js`
(the detailed fittings, from the remodel on), `js/levels/garage.js` (inside the garage), `js/levels/gardenprops.js`
(garden props), `js/levels/furniture.js` (sofas, unit fronts, TV, stair runner, bins; only the garden uses it),
`js/levels/lewisFront.js` (the front and the street), `js/levels/clutter.js` (the cabin's mess, instanced); shared:
kit.js (`Kit.chair`, `Kit.table`), outdoor.js (leaf balls, cones, tufts), carpark.js (`car`).

Status: `todo` · `done (2.31.x)` = remodelled.

Sheets: `scratchpad/remodel/garden/` (`before/`, `after-N/`, `beforeafter-N.png`, `consistency-N.png` per release).

## Everywhere
- [ ] What every part is made of (surface.js material: grain, weave, metal, glaze, paint, stone) — garden.js `tagRange` before finish — 1 → ? — todo
- [ ] Eased edges on every small box (chamfered, catches the light) — garden.js / gardenfit.js `ease` — 1 → ? — todo
- [ ] Relief on the textured surfaces (render, brick, pebbledash, boards, tiles, carpet, paving) — surface.js `reliefFromMaps` — 3 → ? — todo

## House: shell
- [ ] Outer walls, cream render — garden.js `wallRun` (RENDER_T) — 3 → ? — todo
- [ ] Inside wall skins (painted) — garden.js `wallRun` inColor — 2 → ? — todo
- [ ] Floors: dining boards, kitchen tiles, carpet — garden.js `k.floor` — 3 → ? — todo
- [ ] Skirting boards and coving — garden.js `trim` — 1 → ? — todo
- [ ] Door architraves — garden.js `arch` — 1 → ? — todo
- [ ] Back windows (frames, mullion, sills, top-light openers) — garden.js `glaze` + openers — 2 → ? — todo
- [ ] Upstairs windows with nets — garden.js upstairs block — 2 → ? — todo
- [ ] Back door frame, back step, doormats — garden.js back-door block — 1 → ? — todo
- [ ] Front door (inside face), hall window — garden.js front door line — 1 → ? — todo
- [ ] Ceiling — garden.js `ceil` — 1 → ? — todo
- [ ] Hipped roof, soffits, fascias, ridge tiles, gutter — garden.js roof block — 3/1 → ? — todo
- [ ] TV aerials — garden.js roof block — 2 → ? — todo
- [ ] Downpipes with brackets and shoes, waste and overflow pipes, outside tap — garden.js outside block — 2 → ? — todo
- [ ] Weathering streaks on the render — garden.js outside block — 2 → ? — todo
- [ ] Inside walls (dining | kitchen | living | hall) — garden.js `wallRun` (t 0.12) — 2 → ? — todo
- [ ] Wallpaper, dado rails, tongue-and-groove panelling — garden.js `paper`, `tngTex` — 3/1 → ? — todo
- [ ] Light switches and sockets — garden.js `sw` — 1 → ? — todo
- [ ] Ceiling lights (pendant shade, hall light, lamps) — garden.js `k.lamp`, pendant line — 1 → ? — todo

## House: kitchen
- [ ] Base units, carcasses and worktops — garden.js kitchen block `R(...)` — 1 → ? — todo
- [ ] Unit fronts (doors, drawers, handles, plinth) — furniture.js `unitFronts` — 2 → ? — todo
- [ ] Peninsula / island — garden.js island line — 2 → ? — todo
- [ ] Sink and tap — garden.js sink line — 1 → ? — todo
- [ ] Wall cupboards — garden.js kitchen details — 1 → ? — todo
- [ ] Tiled splashback — garden.js `SPL` — 3 → ? — todo
- [ ] Cooker: oven door, hob, extractor hood — garden.js cooker block — 1 → ? — todo
- [ ] Microwave, toaster, kettle, kitchen roll — garden.js kitchen details — 1 → ? — todo
- [ ] Fridge (open: carcass, shelves, drawers, door shelves, handle) — garden.js fridge block — 2 → ? — todo
- [ ] Fridge contents (milk, juice, cans, cheese, eggs, cake, pizza box, ham, shakes, door bottles, jars, butter) — garden.js fridge block — 2 → ? — todo

## House: dining room
- [ ] Dining table — kit.js `Kit.table` (garden: `gardenfit.js`) — 2 → ? — todo
- [x] Dining chairs with pads — kit.js `Kit.chair` — 5 → 5 — done (2.31.142, the pub remodel)
- [ ] Sideboard — garden.js `R(-6.4, 3.0 …)` — 1 → ? — todo
- [ ] Chest of drawers (lamp, photos on top) — garden.js chest block — 3 → ? — todo
- [ ] Tall corner cupboard (boxes on top) — garden.js cupboard block — 3 → ? — todo
- [ ] Pendant shade, table runner, fruit bowl, candlesticks — garden.js dining details — 1/2 → ? — todo
- [ ] Standing photo frame, wall clock — garden.js `fam`/clock — 1/2 → ? — todo
- [ ] Radiators (columns, headers, valves, brackets) — garden.js `rad` — 3 → ? — todo
- [ ] Curtains, tie-backs, rails, brackets — garden.js `curtain` — 2 → ? — todo
- [ ] Picture frames (street views, family photos) — garden.js `pic`, `fam` — 2 → ? — todo

## House: living room and hall
- [ ] L sofa (base, seat and back cushions, arms, feet, pillows) — furniture.js `sofa` — 4 → ? — todo
- [ ] The L's corner piece — garden.js after `sofa` — 2 → ? — todo
- [ ] Armchair — furniture.js `sofa` (seats 1) — 4 → ? — todo
- [ ] Side table, TV unit, speakers, games console — garden.js living block — 1 → ? — todo
- [ ] Corner TV (screen, bezel, stand, soundbar) — furniture.js `tv` — 3 → ? — todo
- [ ] Rug, coffee table, remotes, mug — garden.js living details — 1 → ? — todo
- [ ] Floor lamp, potted plant, wall shelves with ornaments — garden.js living details — 1/2 → ? — todo
- [ ] Hall mirror, carp plaque, key rack, HOME sign — garden.js wall details — 1/2 → ? — todo
- [ ] Stairs (treads, risers) — garden.js stairs loop — 1 → ? — todo
- [ ] Stair runner with brass rods — furniture.js `stairRunner` — 3 → ? — todo
- [ ] Banister (newel post, handrail, spindles) — garden.js banister block — 2 → ? — todo
- [ ] Coats on hooks, shoe rack and shoes, doormat — garden.js hall block — 1 → ? — todo

## Patio
- [ ] Concrete patio and path — garden.js `k.floor(CONCRETE)` — 3 → ? — todo
- [ ] Barbecue (barrel smoker, firebox, chimney, grate, legs, shelf, wheels) — garden.js barbecue block — 3 → ? — todo
- [ ] Terracotta and glazed pots with soil and plants — garden.js `pot`, gardenprops `potSoil`, `spikyPlant` — 3 → ? — todo
- [ ] Big pots with clipped cones — garden.js line after the cool box — 3 → ? — todo
- [x] Purple painted chair — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [ ] Black plastic garden chair — garden.js `pb` block — 1 → ? — todo
- [ ] Pallets against the garage — garden.js pallets loop — 1 → ? — todo
- [ ] Hose reel (on its frame) — gardenprops.js `hoseReel` — 4 → ? — todo
- [ ] Hose reel on the house wall — garden.js back-of-house line — 1 → ? — todo
- [ ] Traffic cone — garden.js cone line — 2 → ? — todo
- [ ] Buckets — garden.js `bucket` — 2 → ? — todo
- [ ] Bistro table — garden.js bistro block — 2 → ? — todo
- [ ] Rusty bistro chair — garden.js bistro block — 3 → ? — todo
- [ ] Cool box — garden.js `R(5.4, 1.2 …)` — 1 → ? — todo
- [ ] Outside light over the back door — garden.js back-of-house line — 1 → ? — todo
- [ ] Wheelie bins — furniture.js `wheelieBin` — 3 → ? — todo
- [ ] Side gate (boards, ledges, latch) — garden.js gate lines — 1 → ? — todo
- [ ] Next door's back (render, windows, door, pipes) — garden.js NEXT DOOR block — 2 → ? — todo
- [ ] Fence top trellis and concrete posts by the houses — garden.js trellis-top lines — 2 → ? — todo

## Garden
- [ ] Lawn, tufts of longer grass — garden.js `grassTex`, outdoor.js `grassTufts` — 3 → ? — todo
- [ ] Stepping stones — garden.js `STONES` — 2 → ? — todo
- [ ] Timber edging across the lawn — garden.js `R(B.x0, -6.66 …)` — 1 → ? — todo
- [ ] Boundary fences (panels, rails, capping, posts) — garden.js `fence` — 3 → ? — todo
- [ ] Soil strips and the flower bed (blooms, bushes) — garden.js `bed`, `bloom` — 2 → ? — todo
- [ ] Daisies and clover, clover tufts — garden.js daisy loops — 2/1 → ? — todo
- [ ] Trellis at the halfway line (posts, uprights, rails, twigs) — garden.js trellis block — 2 → ? — todo
- [ ] Scroll bracket, solar lantern, hanging basket — garden.js trellis block — 2 → ? — todo
- [ ] Table tennis table (top, lines, frame, legs, net, posts, score stand) — garden.js table tennis block — 2 → ? — todo
- [ ] Sun loungers with towels — gardenprops.js `lounger` — 4 → ? — todo
- [ ] Can and magazine between the loungers — garden.js lounger lines — 1 → ? — todo
- [ ] Bird bath with robin — gardenprops.js `birdBath` — 4 → ? — todo
- [ ] Gnome — gardenprops.js `gnome` — 4 → ? — todo
- [ ] Football — gardenprops.js `football` — 4 → ? — todo
- [ ] Solar lights along the stones — garden.js solar lights loop — 2 → ? — todo
- [ ] Lawnmower — gardenprops.js `lawnmower` — 4 → ? — todo
- [ ] Watering can — gardenprops.js `wateringCan` — 4 → ? — todo
- [ ] Wheelbarrow — gardenprops.js `wheelbarrow` — 4 → ? — todo
- [ ] Garden tools against the garage — gardenprops.js `gardenTools` — 4 → ? — todo
- [ ] Incinerator (rust, air holes, lid, chimney, straw) — garden.js incinerator block — 3 → ? — todo
- [ ] Butterflies — garden.js `flutter` — 2 → ? — todo
- [ ] Neighbours' houses over the fences, trees beyond — garden.js world block — 2/1 → ? — todo

## Garage (outside) and the shed
- [ ] Garage walls, pebbledash, brick plinth — garden.js garage block — 3 → ? — todo
- [ ] Felt roofs, fascia, gutter, downpipes — garden.js garage block — 1 → ? — todo
- [ ] Garage door leaf, frame, threshold — garden.js `leaf`, frame line — 1 → ? — todo
- [ ] Outside light, meter box, air bricks, tap — garden.js garage outside block — 1/2 → ? — todo
- [ ] Hanging baskets on brackets — garden.js garage outside block — 2 → ? — todo
- [ ] Stains, crack, moss — garden.js garage outside block — 2 → ? — todo
- [ ] Store window at the back — garden.js `glaze('x', ZB …)` — 2 → ? — todo
- [ ] Shed: clapboard, gables, felt roof, bargeboards, window, door, hinges — garden.js shed block — 2 → ? — todo

## Garage (inside)
- [ ] Strip light — garage.js top — 1 → ? — todo
- [ ] Workbench (top, legs, shelf), vice — garage.js workbench block — 1/2 → ? — todo
- [ ] Pegboard and the tools on it — garage.js pegboard block — 2 → ? — todo
- [ ] Things on the bench (toolbox, jar, can, shaker, sandpaper) — garage.js bench block — 2 → ? — todo
- [ ] Tool chest and crate under the bench — garage.js — 2/1 → ? — todo
- [ ] Metal shelving — garage.js shelving block — 1 → ? — todo
- [ ] Boxes, tubs, protein tubs, spray cans, screenwash on the shelves — garage.js shelving block — 2 → ? — todo
- [ ] Chest freezer — garage.js freezer block — 3 → ? — todo
- [ ] Gym: mat, weights bench, rack, barbell and plates — garage.js gym block — 1/2 → ? — todo
- [ ] Dumbbell rack, dumbbells, kettlebells, spare plates — garage.js gym block — 2/3 → ? — todo
- [ ] Punch bag and bracket — garage.js gym block — 3 → ? — todo
- [ ] Fishing rods, rack, reels — garage.js fishing block — 2 → ? — todo
- [ ] Waders, landing net, keep net — garage.js fishing block — 3/2/1 → ? — todo
- [ ] Tackle box, bait tub, folding chair, wellies — garage.js fishing block — 2/1/1/3 → ? — todo
- [ ] Bike hung from the ceiling — garage.js bike block — 2 → ? — todo
- [ ] Tyres, extension reel — garage.js last lines — 2/1 → ? — todo

## The outside loo
- [ ] Grimy walls, damp patches, ceiling — garden.js loo block — 2 → ? — todo
- [ ] Frosted window, frame, sill — garden.js loo block — 2 → ? — todo
- [ ] Toilet pan and seat — garden.js loo block — 1 → ? — todo
- [ ] High-level cistern, brackets, flush pipe, chain, pull — garden.js loo block — 2 → ? — todo
- [ ] Ladder — garden.js loo block — 1 → ? — todo
- [ ] Loo rolls, bucket, broom, cobweb, bare bulb — garden.js loo block — 1 → ? — todo

## The cabin
- [ ] Walls (clad outside, boards inside), plinth, floor — garden.js cabin block — 3/1 → ? — todo
- [ ] Front window, nets, sill — garden.js cabin front — 2 → ? — todo
- [ ] Double doors (panels, glazing bars, hinges), frame, threshold — garden.js cabin front — 3 → ? — todo
- [ ] Floral curtains, tie-backs, doormat, paving slabs — garden.js cabin front — 2/1 → ? — todo
- [ ] Security light — garden.js cabin front — 1 → ? — todo
- [ ] Diamond lattice panel and posts — garden.js lattice block — 3 → ? — todo
- [ ] Terracotta pot at the corner — garden.js after the lattice — 1 → ? — todo
- [ ] Boarded ceiling, ridge beam, ties, wall plates — garden.js cabin ceiling — 2 → ? — todo
- [ ] Roof, scalloped bargeboards, finial — garden.js cabin roof — 3 → ? — todo
- [ ] Spare room table — kit.js `Kit.table` (garden: gardenfit.js) — 2 → ? — todo
- [x] Spare room chair, purple chair, black chair — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [ ] Big cupboard along the back — garden.js spare room — 1 → ? — todo
- [ ] TV wall: studs, plywood, socket, consumer unit, cable — garden.js TV wall block — 2 → ? — todo
- [ ] Wall TV — furniture.js `tv` (wall) — 3 → ? — todo
- [ ] Dartboard cabinet, doors, chalkboards, chalk, oche — garden.js darts block — 2 → ? — todo
- [ ] High table for the darts — kit.js `Kit.table` round (garden: gardenfit.js) — 2 → ? — todo
- [ ] Cabin sofa with throw — furniture.js `sofa` — 4 → ? — todo
- [ ] Cream armchair — furniture.js `sofa` — 4 → ? — todo
- [ ] Round table — kit.js `Kit.table` round (garden: gardenfit.js) — 2 → ? — todo
- [ ] Black stool — garden.js stool line — 1 → ? — todo
- [ ] Grey coffee table, phones, card machine, marshmallow bowl, lightbox — garden.js coffee table block — 1/2 → ? — todo
- [ ] Fluffy rug — garden.js `fluffTex` — 3 → ? — todo
- [ ] The mess (cans, bottles, pizza boxes, crisps) — clutter.js — 4 → ? — todo
- [ ] Bin, beer crates, bin bags — garden.js mess block — 1/1/2 → ? — todo
- [ ] Festoon lights, fairy lights, LED strip — garden.js lights block — 3 → ? — todo

## The front and the street (lewisFront.js)
- [ ] Front windows (surrounds, frames, openers, nets, sills) — `win` — 3 → ? — todo
- [ ] Front door with fanlight, letterbox, handle, step — door block — 3 → ? — todo
- [ ] Porch canopy — canopy line — 1 → ? — todo
- [ ] Hanging baskets by the door — basket block — 2 → ? — todo
- [ ] Downpipes, meter box, plinth — front lines — 1 → ? — todo
- [ ] Neighbours: next door, the brick end house, roof, chimneys and pots — neighbours block — 3/2 → ? — todo
- [ ] Front lawns, stepping slabs, path — front gardens block — 1 → ? — todo
- [ ] Front fence (concrete posts, red boards, lattice), the little iron gate — fence block — 3/2 → ? — todo
- [ ] Wooden side gate and fence — side gate block — 2 → ? — todo
- [ ] Block-paved drive, the brown garage and its door — drive block — 3/2 → ? — todo
- [ ] Pavement, kerb, road markings, slab joints — street block — 2 → ? — todo
- [ ] Lamp post — street block — 2 → ? — todo
- [x] Parked car — carpark.js `car` — 5 → 5 — done (2.31.150, the pub remodel)
- [ ] Wheelie bins on the drive — bins block — 1 → ? — todo
- [ ] Round bushes, hedges — outdoor.js `leafyBall`, `leafyHedge` — 4 → ? — todo

## Map audit
Before: 226 garden entries in `tests/mapaudit_known.json` (float 44, gap 42, into 20, overlap 63, through 35, zfight 22).
