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
- [x] What every part is made of (surface.js material: grain, weave, metal, glaze, paint, stone) — garden.js `tagRange` before finish — 1 → 5 — done, gardenfit.js `tagAll` (pale creams paint, not pine) (2.31.163)
- [x] Eased edges on every small box (chamfered, catches the light) — garden.js / gardenfit.js `ease` — 1 → 5 — done, gardenfit.js `ease` (walls keep square edges) (2.31.163)
- [x] Relief on the textured surfaces (render, brick, pebbledash, boards, tiles, carpet, paving) — surface.js `reliefFromMaps` — 3 → 5 — done, `reliefFromMaps` on the house (2.31.163)

## House: shell
- [ ] Outer walls, cream render — garden.js `wallRun` (RENDER_T) — 3 → ? — todo
- [ ] Inside wall skins (painted) — garden.js `wallRun` inColor — 2 → ? — todo
- [ ] Floors: dining boards, kitchen tiles, carpet — garden.js `k.floor` — 3 → ? — todo
- [x] Skirting boards and coving — garden.js `trim` — 1 → 5 — done, `trimRun`: torus skirting, cove (2.31.163)
- [x] Door architraves — garden.js `arch` — 1 → 5 — done, `architrave`: plinth blocks, bead (2.31.163)
- [ ] Back windows (frames, mullion, sills, top-light openers) — garden.js `glaze` + openers — 2 → ? — todo
- [ ] Upstairs windows with nets — garden.js upstairs block — 2 → ? — todo
- [ ] Back door frame, back step, doormats — garden.js back-door block — 1 → 4 — part, coir mats with borders (`doormat`); frame and step still eased boxes (2.31.163)
- [ ] Front door (inside face), hall window — garden.js front door line — 1 → ? — todo
- [ ] Ceiling — garden.js `ceil` — 1 → ? — todo
- [ ] Hipped roof, soffits, fascias, ridge tiles, gutter — garden.js roof block — 3/1 → ? — todo
- [ ] TV aerials — garden.js roof block — 2 → ? — todo
- [ ] Downpipes with brackets and shoes, waste and overflow pipes, outside tap — garden.js outside block — 2 → ? — todo
- [ ] Weathering streaks on the render — garden.js outside block — 2 → ? — todo
- [ ] Inside walls (dining | kitchen | living | hall) — garden.js `wallRun` (t 0.12) — 2 → ? — todo
- [ ] Wallpaper, dado rails, tongue-and-groove panelling — garden.js `paper`, `tngTex` — 3/1 → ? — todo
- [x] Light switches and sockets — garden.js `sw` — 1 → 5 — done, `switchPlate`: rocker, double socket, screws (2.31.163)
- [x] Ceiling lights (pendant shade, hall light, lamps) — garden.js `k.lamp`, pendant line — 1 → 5 — done, `pendant`: rose, flex, lathe shades (2.31.163)

## House: kitchen
- [ ] Base units, carcasses and worktops — garden.js kitchen block `R(...)` — 1 → 4 — part, split round the cooker, bullnose edges (`worktopEdge`) (2.31.163)
- [x] Unit fronts (doors, drawers, handles, plinth) — furniture.js `unitFronts` — 2 → 5 — done, shaker fronts, bar handles on stand-offs (furniture.js) (2.31.163)
- [ ] Peninsula / island — garden.js island line — 2 → 4 — part, shaker fronts round it (2.31.163)
- [x] Sink and tap — garden.js sink line — 1 → 5 — done, `sink`: bowl, drainer ribs, plug, swan-neck mixer (2.31.163)
- [x] Wall cupboards — garden.js kitchen details — 1 → 5 — done, `cabinet` wall units, shaker doors (2.31.163)
- [ ] Tiled splashback — garden.js `SPL` — 3 → ? — todo
- [x] Cooker: oven door, hob, extractor hood — garden.js cooker block — 1 → 5 — done, `cooker`, `hood` (2.31.163)
- [x] Microwave, toaster, kettle, kitchen roll — garden.js kitchen details — 1 → 5 — done, `microwave`, `toaster`, `kettle`, `kitchenRoll` (2.31.163)
- [ ] Fridge (open: carcass, shelves, drawers, door shelves, handle) — garden.js fridge block — 2 → ? — todo
- [ ] Fridge contents (milk, juice, cans, cheese, eggs, cake, pizza box, ham, shakes, door bottles, jars, butter) — garden.js fridge block — 2 → ? — todo

## House: dining room
- [x] Dining table — kit.js `Kit.table` (garden: `gardenfit.js`) — 2 → 5 — done, gardenfit `table`: moulded top, apron, turned legs (2.31.163)
- [x] Dining chairs with pads — kit.js `Kit.chair` — 5 → 5 — done (2.31.142, the pub remodel)
- [x] Sideboard — garden.js `R(-6.4, 3.0 …)` — 1 → 5 — done, `cabinet`: panelled doors, drawers, cove (2.31.163)
- [x] Chest of drawers (lamp, photos on top) — garden.js chest block — 3 → 5 — done, `cabinet` (2.31.163)
- [x] Tall corner cupboard (boxes on top) — garden.js cupboard block — 3 → 5 — done, `cabinet` with cornice (2.31.163)
- [ ] Pendant shade, table runner, fruit bowl, candlesticks — garden.js dining details — 1/2 → 4 — part, pendant done; runner, bowl, candlesticks still simple (2.31.163)
- [ ] Standing photo frame, wall clock — garden.js `fam`/clock — 1/2 → ? — todo
- [x] Radiators (columns, headers, valves, brackets) — garden.js `rad` — 3 → 5 — done, `radiator` (2.31.163)
- [x] Curtains, tie-backs, rails, brackets — garden.js `curtain` — 2 → 5 — done, `curtain`: pleated, pole, finials, rings, tie-back (2.31.163)
- [x] Picture frames (street views, family photos) — garden.js `pic`, `fam` — 2 → 5 — done, `frame`: moulded bars, gilt slip, mount (2.31.163)

## House: living room and hall
- [x] L sofa (base, seat and back cushions, arms, feet, pillows) — furniture.js `sofa` — 4 → 5 — done, piping, buttons, scroll arms, turned feet (furniture.js) (2.31.163)
- [ ] The L's corner piece — garden.js after `sofa` — 2 → ? — todo
- [x] Armchair — furniture.js `sofa` (seats 1) — 4 → 5 — done, furniture.js `sofa` (2.31.163)
- [ ] Side table, TV unit, speakers, games console — garden.js living block — 1 → 4 — part, cabinets done; speakers, console still simple (2.31.163)
- [x] Corner TV (screen, bezel, stand, soundbar) — furniture.js `tv` — 3 → 5 — done, bezel, back, neck, oval foot, grille soundbar (2.31.163)
- [x] Rug, coffee table, remotes, mug — garden.js living details — 1 → 5 — done, `rug`, `table`, `remote`, `mug` (2.31.163)
- [x] Floor lamp, potted plant, wall shelves with ornaments — garden.js living details — 1/2 → 5 — done, `floorLamp`, `houseplant`, `shelves` (2.31.163)
- [x] Hall mirror, carp plaque, key rack, HOME sign — garden.js wall details — 1/2 → 5 — done, `mirror`, `frame`, `keyRack`, `plank` (2.31.163)
- [ ] Stairs (treads, risers) — garden.js stairs loop — 1 → ? — todo
- [x] Stair runner with brass rods — furniture.js `stairRunner` — 3 → 5 — done, wrapped nosings, rods in brackets, finials (2.31.163)
- [x] Banister (newel post, handrail, spindles) — garden.js banister block — 2 → 5 — done, `banister`: moulded rail, turned spindles, panelled newel (2.31.163)
- [x] Coats on hooks, shoe rack and shoes, doormat — garden.js hall block — 1 → 5 — done, `coat`, `shoeRack`, `doormat` (2.31.163)

## Patio
- [ ] Concrete patio and path — garden.js `k.floor(CONCRETE)` — 3 → ? — todo
- [x] Barbecue (barrel smoker, firebox, chimney, grate, legs, shelf, wheels) — garden.js barbecue block — 3 → 5 — done, `bbqDetails`: bands, firebox lid, damper, wheels, thermometer, tools (2.31.163)
- [x] Terracotta and glazed pots with soil and plants — garden.js `pot`, gardenprops `potSoil`, `spikyPlant` — 3 → 5 — done, `flowerPot`: rolled rims, drainage feet, glaze, soil (2.31.169)
- [x] Big pots with clipped cones — garden.js line after the cool box — 3 → 5 — done, `flowerPot` (the big ones) (2.31.169)
- [x] Purple painted chair — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [x] Black plastic garden chair — garden.js `pb` block — 1 → 5 — done, `plasticChair` (2.31.163)
- [x] Pallets against the garage — garden.js pallets loop — 1 → 5 — done, `pallet`: boards, stringers, nails (2.31.163)
- [ ] Hose reel (on its frame) — gardenprops.js `hoseReel` — 4 → ? — todo
- [x] Hose reel on the house wall — garden.js back-of-house line — 1 → 5 — done, `wallReel` (2.31.163)
- [x] Traffic cone — garden.js cone line — 2 → 5 — done, `trafficCone` (2.31.163)
- [x] Buckets — garden.js `bucket` — 2 → 5 — done, `bucket` (2.31.163)
- [x] Bistro table — garden.js bistro block — 2 → 5 — done, `bistroTable` (2.31.163)
- [ ] Rusty bistro chair — garden.js bistro block — 3 → 4 — part, rings added (2.31.163)
- [x] Cool box — garden.js `R(5.4, 1.2 …)` — 1 → 5 — done, `coolBox` (2.31.163)
- [x] Outside light over the back door — garden.js back-of-house line — 1 → 5 — done, `wallLantern` (2.31.163)
- [ ] Wheelie bins — furniture.js `wheelieBin` — 3 → 4 — part, ribs, rim, lid lip, hinges, hubs (furniture.js; Prop Hunt's bin too) (2.31.163)
- [x] Side gate (boards, ledges, latch) — garden.js gate lines — 1 → 5 — done, `sideGate`: boards, ledges, brace, T-hinges, ring latch (2.31.163)
- [ ] Next door's back (render, windows, door, pipes) — garden.js NEXT DOOR block — 2 → ? — todo
- [ ] Fence top trellis and concrete posts by the houses — garden.js trellis-top lines — 2 → ? — todo

## Garden
- [x] Lawn, tufts of longer grass — ground.js `groundPatch`, outdoor.js `grassTufts` — 3 → 5 — done: gentle rises and dips (flat by paving, walls and props), blade texture with a normal map, dry and lush patches, worn spots, mowing stripes; feet follow it (`room.floorAt`) (2.31.166)
- [x] Stepping stones — garden.js `STONES` — 2 → 5 — done, `stepStone`: worn edges, pitted tops, set into the turf (2.31.169)
- [x] Timber edging across the lawn — garden.js `R(B.x0, -6.66 …)` — 1 → 5 — done, `lawnEdging`: boards with butt joints, stakes, nails; stops at the trellis post (2.31.169)
- [ ] Boundary fences (panels, rails, capping, posts) — garden.js `fence` — 3 → 4 — part, post caps (`postCap`) and concrete gravel boards (`gravelBoards`); the panels are still the old boards (2.31.169)
- [ ] Soil strips and the flower bed (blooms, bushes) — garden.js `bed`, `bloom` — 2 → ? — todo
- [x] Daisies and clover, clover tufts — garden.js daisy loops — 2/1 → 5 — done, `daisy` and `clover`: petals, eyes, leaves, trefoils, flower heads, set on the bumpy lawn, never on paving (2.31.169)
- [ ] Trellis at the halfway line (posts, uprights, rails, twigs) — garden.js trellis block — 2 → ? — todo
- [ ] Scroll bracket, solar lantern, hanging basket — garden.js trellis block — 2 → ? — todo
- [x] Table tennis table (top, lines, frame, legs, net, posts, score stand) — garden.js table tennis block — 2 → 5 — done, `pingPongTable`: edged top and lines, aluminium trim, folding undercarriage, braces, wheels, net clamps and mesh (2.31.169)
- [ ] Sun loungers with towels — gardenprops.js `lounger` — 4 → ? — todo
- [x] Can and magazine between the loungers — garden.js lounger lines — 1 → 5 — done, `drinksCan` and `magazine` (2.31.169)
- [ ] Bird bath with robin — gardenprops.js `birdBath` — 4 → ? — todo
- [ ] Gnome — gardenprops.js `gnome` — 4 → ? — todo
- [ ] Football — gardenprops.js `football` — 4 → ? — todo
- [x] Solar lights along the stones — garden.js solar lights loop — 2 → 5 — done, `solarLight`: stake, body, panel, frosted head (2.31.169)
- [ ] Lawnmower — gardenprops.js `lawnmower` — 4 → ? — todo
- [ ] Watering can — gardenprops.js `wateringCan` — 4 → ? — todo
- [ ] Wheelbarrow — gardenprops.js `wheelbarrow` — 4 → ? — todo
- [ ] Garden tools against the garage — gardenprops.js `gardenTools` — 4 → ? — todo
- [ ] Incinerator (rust, air holes, lid, chimney, straw) — garden.js incinerator block — 3 → 4 — part, the green cones round it are proper grass clumps (`grassClump`); the bin itself is unchanged (2.31.169)
- [ ] Butterflies — garden.js `flutter` — 2 → ? — todo
- [ ] Neighbours' houses over the fences, trees beyond — garden.js world block — 2/1 → ? — todo

## Garage (outside) and the shed
- [ ] Garage walls, pebbledash, brick plinth — garden.js garage block — 3 → ? — todo
- [ ] Felt roofs, fascia, gutter, downpipes — garden.js garage block — 1 → 4 — part, a half-round `gutter` with stop ends and brackets, round `downpipe`s with collars, offsets and shoes; the felt roofs are unchanged (2.31.174)
- [ ] Garage door leaf, frame, threshold — garden.js `leaf`, frame line — 1 → ? — todo
- [x] Outside light, meter box, air bricks, tap — garden.js garage outside block — 1/2 → 5 — done: a caged `bulkhead` light, a `meterBox` with its window, lock and duct, terracotta `airBrick`s in the plinth, a brass `outsideTap` with a hose connector (2.31.174)
- [x] Hanging baskets on brackets — garden.js garage outside block — 2 → 5 — done, `hangingBasket`: scrolled brackets, chains, wire basket with liner, trailing flowers (2.31.174)
- [ ] Stains, crack, moss — garden.js garage outside block — 2 → ? — todo
- [ ] Store window at the back — garden.js `glaze('x', ZB …)` — 2 → ? — todo
- [x] Shed: clapboard, gables, felt roof, bargeboards, window, door, hinges — garden.js shed block — 2 → 5 — done, `shedTrim`: corner boards, bargeboards with finials, a white window frame and sill on the wall, a ledged door with T-hinges, hasp and padlock (2.31.172)

## Garage (inside)
- [x] Strip light — garage.js top — 1 → 5 — done: batten, diffuser, end caps, the pull cord (2.31.172)
- [x] Workbench (top, legs, shelf), vice — garage.js workbench block — 1/2 → 5 — done: boarded top with bolts, apron, legs and rails, lower shelf; a cast vice with jaws, screw and tommy bar (2.31.172)
- [x] Pegboard and the tools on it — garage.js pegboard block — 2 → 5 — done: holed board on battens, hooks, hammer, saws, screwdrivers, spanners, pliers, drill (2.31.172)
- [x] Things on the bench (toolbox, jar, can, shaker, sandpaper) — garage.js bench block — 2 → 5 — done: toolbox, a jar of screws, can, shaker, sandpaper (2.31.172)
- [x] Tool chest and crate under the bench — garage.js — 2/1 → 5 — done: drawer chest with handles; a bottle crate with bottles (2.31.172)
- [x] Metal shelving — garage.js shelving block — 1 → 5 — done: boltless slotted-angle shelving with feet, beams and chipboard decks, off the wall (2.31.172)
- [x] Boxes, tubs, protein tubs, spray cans, screenwash on the shelves — garage.js shelving block — 2 → 5 — done: card boxes with flaps, tape and labels, tubs with lids and bands, spray cans, screenwash jerrycans (2.31.172)
- [x] Chest freezer — garage.js freezer block — 3 → 5 — done: rounded cabinet, lid seal, handle, hinges, thermostat lights, kick grille (2.31.172)
- [x] Gym: mat, weights bench, rack, barbell and plates — garage.js gym block — 1/2 → 5 — done: rubber tiles, padded bench, rack, bar with collars and plates (2.31.172)
- [x] Dumbbell rack, dumbbells, kettlebells, spare plates — garage.js gym block — 2/3 → 5 — done: rack, hex dumbbells, kettlebells, spare plates (2.31.172)
- [x] Punch bag and bracket — garage.js gym block — 3 → 5 — done: stitched bag, top cap, swivel, four chains, the ceiling bracket (2.31.172)
- [x] Fishing rods, rack, reels — garage.js fishing block — 2 → 5 — done: rack with notches and foot tray, rods with guides, reels and handles (2.31.172)
- [x] Waders, landing net, keep net — garage.js fishing block — 3/2/1 → 5 — done: waders on their hook, a landing net with hoop and mesh, a folded keep net (2.31.172)
- [x] Tackle box, bait tub, folding chair, wellies — garage.js fishing block — 2/1/1/3 → 5 — done: cantilever tackle box, bait tub, folding chair, wellies with tread and buckles (2.31.172)
- [x] Bike hung from the ceiling — garage.js bike block — 2 → 5 — done: spoked wheels with tyres, frame, saddle, bars, chainring and cranks, on hooks (2.31.172)
- [x] Tyres, extension reel — garage.js last lines — 2/1 → 5 — done: stacked tyres with tread; an extension reel with sockets and handle (2.31.172)

## The outside loo
- [ ] Grimy walls, damp patches, ceiling — garden.js loo block — 2 → ? — todo
- [ ] Frosted window, frame, sill — garden.js loo block — 2 → ? — todo
- [x] Toilet pan and seat — garden.js loo block — 1 → 5 — done, `looPan`: pedestal, bowl, water, seat, the lid up against the flush pipe (2.31.169)
- [ ] High-level cistern, brackets, flush pipe, chain, pull — garden.js loo block — 2 → 4 — part, `cistern` (ribbed, scrolled brackets, lever); the flush pipe and chain are still simple (2.31.169)
- [x] Ladder — garden.js loo block — 1 → 5 — done, `ladder`: aluminium stiles, ridged rungs, rubber feet, end caps (2.31.172)
- [x] Loo rolls, bucket, broom, cobweb, bare bulb — garden.js loo block — 1 → 5 — done: `looRoll`, `mopBucket`, `broom`, `cobweb` (into the room), `bareBulb` (rose, flex, holder, filament) (2.31.172)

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
- [x] Spare room table — kit.js `Kit.table` (garden: gardenfit.js) — 2 → 5 — done, gardenfit `table` (2.31.163)
- [x] Spare room chair, purple chair, black chair — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [x] Big cupboard along the back — garden.js spare room — 1 → 5 — done, `cabinet` (2.31.163)
- [ ] TV wall: studs, plywood, socket, consumer unit, cable — garden.js TV wall block — 2 → ? — todo
- [x] Wall TV — furniture.js `tv` (wall) — 3 → 5 — done, furniture.js `tv` (2.31.163)
- [ ] Dartboard cabinet, doors, chalkboards, chalk, oche — garden.js darts block — 2 → ? — todo
- [x] High table for the darts — kit.js `Kit.table` round (garden: gardenfit.js) — 2 → 5 — done, gardenfit `table` round (2.31.163)
- [x] Cabin sofa with throw — furniture.js `sofa` — 4 → 5 — done, furniture.js `sofa`, fringed throw (2.31.163)
- [x] Cream armchair — furniture.js `sofa` — 4 → 5 — done, furniture.js `sofa` (2.31.163)
- [x] Round table — kit.js `Kit.table` round (garden: gardenfit.js) — 2 → 5 — done, gardenfit `table` round (2.31.163)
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
- [ ] Wheelie bins on the drive — bins block — 1 → 4 — part, ribs, rim, lid lip, hinges, hubs (furniture.js; Prop Hunt's bin too) (2.31.163)
- [ ] Round bushes, hedges — outdoor.js `leafyBall`, `leafyHedge` — 4 → ? — todo

## Map audit
Before: 226 garden entries in `tests/mapaudit_known.json` (float 44, gap 42, into 20, overlap 63, through 35, zfight 22).
After batch 1 (2.31.163): 179 (227 listed before, counting a duplicate). Walls keep square edges (`noEase`), so their entries didn't move.
