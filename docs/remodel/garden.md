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
- [x] Outer walls, cream render — garden.js `wallRun` (RENDER_T) — 3 → 5 — done, a plinth band with a bellcast bead, rain streaks fading down from the sills and gutter (2.31.180)
- [x] Inside wall skins (painted) — garden.js `wallRun` inColor — 2 → 5 — done, gardenfit6 `paintSkin` on every inside face (roller laps, the brush cut-in under the ceiling, shading into the corners, the hoover's knocks over the skirting, the sofa's and the armchair's rubs, grubby hands round the switches and doorways, a cleaner patch and an empty hook where a picture hung); the old 1cm skin boxes are gone, so nothing pokes through them (2.31.201)
- [x] Floors: dining boards, kitchen tiles, carpet — garden.js `k.floor` — 3 → 5 — done, gardenfit6 `boardFloor` (each board its own tone, staggered butt joints with their nails, a worn path from the kitchen round the table, dust along the walls), `tileFloor` (each tile its own tone, one from another batch, one cracked corner to corner with a chip, a dulled path, grime along the units), carpet on `floorSheet` (traffic lanes, darker along the skirting, a tea stain by the sofa), `doorBar` where floors meet (oak T-bar, brass and aluminium strips). kit.js `floor` itself stays for the shared pass (2.31.201)
- [x] Skirting boards and coving — garden.js `trim` — 1 → 5 — done, `trimRun`: torus skirting, cove (2.31.163)
- [x] Door architraves — garden.js `arch` — 1 → 5 — done, `architrave`: plinth blocks, bead (2.31.163)
- [x] Back windows (frames, mullion, sills, top-light openers) — garden.js `glaze` + openers — 2 → 5 — done, gardenfit3.js `windowUnit`: rounded uPVC frames, beads and gaskets, top-hung sashes with lever handles, trickle vents, sloped sills with drips and end caps, window boards (2.31.180)
- [x] Upstairs windows with nets — garden.js upstairs block — 2 → 5 — done, `windowUnit` (top openers), nets behind (2.31.180)
- [x] Back door frame, back step, doormats — garden.js back-door block — 1 → 5 — done, `doorFrame` (rebate stops, butt hinges, keep, ribbed threshold, weather bar), `doorLeaf` hung open, `backStep` (bullnose, wear, a chip) (2.31.180)
- [x] Front door (inside face), hall window — garden.js front door line — 1 → 5 — done, gardenfit6 `frontDoorIn`: the frame filling the hole (it showed a gap over the door) with gaskets, the leaf with two fielded panels, the fanlight's obscure glass in its bead with the radial bars, the letterbox's brush cowl, lever on a backplate and a thumb-turn, hinge knuckles, a brush strip, the door chain; an architrave; the key rack moved off the frame (2.31.201)
- [x] Ceiling — garden.js `ceil` — 1 → 5 — done, Artex stipple (`stippleTex`), `loftHatch`, two `smokeAlarm`s (2.31.180)
- [x] Hipped roof, soffits, fascias, ridge tiles, gutter — garden.js roof block — 3/1 → 5 — done, `fasciaRun` (moulded, soffit vents), `gutterRun` (half-round, brackets, unions, outlets), `ridgeRun` (half-round ridge and hip tiles on mortar) (2.31.180)
- [x] TV aerials — garden.js roof block — 2 → 5 — done, `aerial` (mast, clamps, boom, dipole box, directors, reflector, coax) (2.31.180)
- [x] Downpipes with brackets and shoes, waste and overflow pipes, outside tap — garden.js outside block — 2 → 5 — done, `downpipeRun` (swan necks, sockets, clips, shoes, gullies), `pipeRun` waste and overflow with clips, `wallTap` (2.31.180)
- [x] Weathering streaks on the render — garden.js outside block — 2 → 5 — done, `streak` (vertex-colour fades under sills and at random) (2.31.180)
- [x] Inside walls (dining | kitchen | living | hall) — garden.js `wallRun` (t 0.12) — 2 → 5 — done, painted skins both sides (`paintSkin`), corner beads on the two free ends (`wallEnd`), a hairline crack over the dining room door (`hairCrack`); they stop at the outer walls' faces now (they ran into them) (2.31.201)
- [x] Wallpaper, dado rails, tongue-and-groove panelling — garden.js `paper`, `tngTex` — 3/1 → 5 — done, moulded dado rails (torus and fillets) (2.31.180)
- [x] Light switches and sockets — garden.js `sw` — 1 → 5 — done, `switchPlate`: rocker, double socket, screws (2.31.163)
- [x] Ceiling lights (pendant shade, hall light, lamps) — garden.js `k.lamp`, pendant line — 1 → 5 — done, `pendant`: rose, flex, lathe shades (2.31.163)

## House: kitchen
- [x] Base units, carcasses and worktops — garden.js kitchen block `R(...)` — 1 → 5 — done, an upstand under the window, chrome tile trims, double sockets on the splashbacks (2.31.180)
- [x] Unit fronts (doors, drawers, handles, plinth) — furniture.js `unitFronts` — 2 → 5 — done, shaker fronts, bar handles on stand-offs (furniture.js) (2.31.163)
- [x] Peninsula / island — garden.js island line — 2 → 5 — done, bullnosed edges on its three open sides (2.31.180)
- [x] Sink and tap — garden.js sink line — 1 → 5 — done, `sink`: bowl, drainer ribs, plug, swan-neck mixer (2.31.163)
- [x] Wall cupboards — garden.js kitchen details — 1 → 5 — done, `cabinet` wall units, shaker doors (2.31.163)
- [x] Tiled splashback — garden.js `SPL` — 3 → 5 — done, chrome trims along the top, double sockets (2.31.180)
- [x] Cooker: oven door, hob, extractor hood — garden.js cooker block — 1 → 5 — done, `cooker`, `hood` (2.31.163)
- [x] Microwave, toaster, kettle, kitchen roll — garden.js kitchen details — 1 → 5 — done, `microwave`, `toaster`, `kettle`, `kitchenRoll` (2.31.163)
- [x] Fridge (open: carcass, shelves, drawers, door shelves, handle) — garden.js fridge block — 2 → 5 — done, gardenfit3.js `fridge` / `fridgeDoor`: rounded cabinet, plinth grille, feet, moulded liner, fan grille, light, thermostat, glass shelves with trims and runners, salad drawers, door bins, seal, hinges (2.31.180)
- [x] Fridge contents (milk, juice, cans, cheese, eggs, cake, pizza box, ham, shakes, door bottles, jars, butter) — garden.js fridge block — 2 → 5 — done, `fridgeFood`: milk with handles and caps, gable cartons, cans with rims and pulls, wrapped cheese, an egg box, a cake with a slice gone, a pizza box ajar, shakes with sports caps, door bottles with labels (2.31.180)

## House: dining room
- [x] Dining table — kit.js `Kit.table` (garden: `gardenfit.js`) — 2 → 5 — done, gardenfit `table`: moulded top, apron, turned legs (2.31.163)
- [x] Dining chairs with pads — kit.js `Kit.chair` — 5 → 5 — done (2.31.142, the pub remodel)
- [x] Sideboard — garden.js `R(-6.4, 3.0 …)` — 1 → 5 — done, `cabinet`: panelled doors, drawers, cove (2.31.163)
- [x] Chest of drawers (lamp, photos on top) — garden.js chest block — 3 → 5 — done, `cabinet` (2.31.163)
- [x] Tall corner cupboard (boxes on top) — garden.js cupboard block — 3 → 5 — done, `cabinet` with cornice (2.31.163)
- [x] Pendant shade, table runner, fruit bowl, candlesticks — garden.js dining details — 1/2 → 5 — done, `runner` (fringe, stripes), `fruitBowl` (glazed, apples with stalks, an orange, bananas, a pear), `candlestick` (turned brass, drips, wick) (2.31.180)
- [x] Standing photo frame, wall clock — garden.js `fam`/clock — 1/2 → 5 — done, `standFrame` (bezel, back, strut), `clockCase` (turned bezel, hands, boss) (2.31.180)
- [x] Radiators (columns, headers, valves, brackets) — garden.js `rad` — 3 → 5 — done, `radiator` (2.31.163)
- [x] Curtains, tie-backs, rails, brackets — garden.js `curtain` — 2 → 5 — done, `curtain`: pleated, pole, finials, rings, tie-back (2.31.163)
- [x] Picture frames (street views, family photos) — garden.js `pic`, `fam` — 2 → 5 — done, `frame`: moulded bars, gilt slip, mount (2.31.163)

## House: living room and hall
- [x] L sofa (base, seat and back cushions, arms, feet, pillows) — furniture.js `sofa` — 4 → 5 — done, piping, buttons, scroll arms, turned feet (furniture.js) (2.31.163)
- [x] The L's corner piece — garden.js after `sofa` — 2 → 5 — done, `sofaReturn` (upholstered back, buttoned leaning cushion, piping) (2.31.180)
- [x] Armchair — furniture.js `sofa` (seats 1) — 4 → 5 — done, furniture.js `sofa` (2.31.163)
- [x] Side table, TV unit, speakers, games console — garden.js living block — 1 → 5 — done, music.js `speakerMesh` (one merged cabinet: baffle, moulded surrounds, bolted baskets, bass port, badge, terminals), `gamesConsole` with its pad on the coffee table (2.31.180)
- [x] Corner TV (screen, bezel, stand, soundbar) — furniture.js `tv` — 3 → 5 — done, bezel, back, neck, oval foot, grille soundbar (2.31.163)
- [x] Rug, coffee table, remotes, mug — garden.js living details — 1 → 5 — done, `rug`, `table`, `remote`, `mug` (2.31.163)
- [x] Floor lamp, potted plant, wall shelves with ornaments — garden.js living details — 1/2 → 5 — done, `floorLamp`, `houseplant`, `shelves` (2.31.163)
- [x] Hall mirror, carp plaque, key rack, HOME sign — garden.js wall details — 1/2 → 5 — done, `mirror`, `frame`, `keyRack`, `plank` (2.31.163)
- [x] Stairs (treads, risers) — garden.js stairs loop — 1 → 5 — done, `stairDress`: oak treads with bullnosed nosings and scotias, painted risers, a closed string with capping, a painted spandrel with framed panels (2.31.180)
- [x] Stair runner with brass rods — furniture.js `stairRunner` — 3 → 5 — done, wrapped nosings, rods in brackets, finials (2.31.163)
- [x] Banister (newel post, handrail, spindles) — garden.js banister block — 2 → 5 — done, `banister`: moulded rail, turned spindles, panelled newel (2.31.163)
- [x] Coats on hooks, shoe rack and shoes, doormat — garden.js hall block — 1 → 5 — done, `coat`, `shoeRack`, `doormat` (2.31.163)

## Patio
- [x] Concrete patio and path — garden.js `concreteBays` (was `k.floor(CONCRETE)`) — 3 → 5 — done, gardenfit5 `concreteBays` (poured bays on a fine grid: mottle, tamp lines, damp along the walls, algae by the lawn, the barbecue's grease, a pot's rust ring, a paint splash; expansion joints, hairline cracks, grass tufts and dandelion rosettes in the joints). Two floors fewer (2.31.196)
- [x] Barbecue (barrel smoker, firebox, chimney, grate, legs, shelf, wheels) — garden.js barbecue block — 3 → 5 — done, `bbqDetails`: bands, firebox lid, damper, wheels, thermometer, tools (2.31.163)
- [x] Terracotta and glazed pots with soil and plants — garden.js `pot`, gardenprops `potSoil`, `spikyPlant` — 3 → 5 — done, `flowerPot`: rolled rims, drainage feet, glaze, soil (2.31.169)
- [x] Big pots with clipped cones — garden.js line after the cool box — 3 → 5 — done, `flowerPot` (the big ones) (2.31.169)
- [x] Purple painted chair — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [x] Black plastic garden chair — garden.js `pb` block — 1 → 5 — done, `plasticChair` (2.31.163)
- [x] Pallets against the garage — garden.js pallets loop — 1 → 5 — done, `pallet`: boards, stringers, nails (2.31.163)
- [x] Hose reel (on its frame) — gardenprops.js `hoseReel` — 4 → 5 — done, hub caps, rubber feet, a brass hose connector, the gun's nozzle and trigger (2.31.180)
- [x] Hose reel on the house wall — garden.js back-of-house line — 1 → 5 — done, `wallReel` (2.31.163)
- [x] Traffic cone — garden.js cone line — 2 → 5 — done, `trafficCone` (2.31.163)
- [x] Buckets — garden.js `bucket` — 2 → 5 — done, `bucket` (2.31.163)
- [x] Bistro table — garden.js bistro block — 2 → 5 — done, `bistroTable` (2.31.163)
- [x] Rusty bistro chair — garden.js bistro block — 3 → 5 — done, finials on the back, ball feet, rivets through the slats and the back rails (2.31.180)
- [x] Cool box — garden.js `R(5.4, 1.2 …)` — 1 → 5 — done, `coolBox` (2.31.163)
- [x] Outside light over the back door — garden.js back-of-house line — 1 → 5 — done, `wallLantern` (2.31.163)
- [x] Wheelie bins — furniture.js `wheelieBin` — 3 → 5 — done, tread round the tyres, a hinge pin, ribs on the lid, scuffs on the foot (inside the Prop Hunt outline) (2.31.180)
- [x] Side gate (boards, ledges, latch) — garden.js gate lines — 1 → 5 — done, `sideGate`: boards, ledges, brace, T-hinges, ring latch (2.31.163)
- [x] Next door's back (render, windows, door, pipes) — garden.js NEXT DOOR block — 2 → 5 — done, a real back wall (`wallRun`) with `windowUnit`s, nets, `doorFrame` and a shut `doorLeaf`, `downpipeRun`s, a waste pipe (2.31.180)
- [x] Fence top trellis and concrete posts by the houses — garden.js `fenceRuns` — 2 → 5 — done, gardenfit5 `concretePost` (slotted: two cheeks and the web, the panels and trellis dropped into the slots, weathered top, lichen, a rust run) and `trellisPanel` (framed, square laths, uprights one face and rails the other, patchy stain) (2.31.194)

## Garden
- [x] Lawn, tufts of longer grass — ground.js `groundPatch`, outdoor.js `grassTufts` — 3 → 5 — done: gentle rises and dips (flat by paving, walls and props), blade texture with a normal map, dry and lush patches, worn spots, mowing stripes; feet follow it (`room.floorAt`) (2.31.166)
- [x] Stepping stones — garden.js `STONES` — 2 → 5 — done, `stepStone`: worn edges, pitted tops, set into the turf (2.31.169)
- [x] Timber edging across the lawn — garden.js `R(B.x0, -6.66 …)` — 1 → 5 — done, `lawnEdging`: boards with butt joints, stakes, nails; stops at the trellis post (2.31.169)
- [x] Boundary fences (panels, rails, capping, posts) — garden.js `fence` (colliders) + `fenceRuns` — 3 → 5 — done, gardenfit5 `fencePanels` (feather-edge boards lapped and tinted one by one, some gone silver, algae and wet at the foot; three rails with rusty nails, capping with lichen and its counter batten, concrete gravel boards in the slots) between `timberPost`s (checks, dark wet foot, pyramid caps; low ones under the shed eave). Built after the stretch, so the boards keep their spacing and extra posts fill the gaps the stretch opened (2.31.194)
- [x] Soil strips and the flower bed (blooms, bushes) — garden.js `bed`, `bloom` — 2 → 5 — done, gardenfit5 `soilTop` (clods, bark chips, flints, timber edging boards) and `flower` (stem and leaves; daisies, tulip cups, geranium balls by colour), the same rnd() draws (2.31.196)
- [x] Daisies and clover, clover tufts — garden.js daisy loops — 2/1 → 5 — done, `daisy` and `clover`: petals, eyes, leaves, trefoils, flower heads, set on the bumpy lawn, never on paving (2.31.169)
- [x] Trellis at the halfway line (posts, uprights, rails, twigs) — garden.js trellis block — 2 → 5 — done, `concretePost` x3 and `trellisPanel` x2 (2.31.194)
- [x] Scroll bracket, solar lantern, hanging basket — garden.js trellis block — 2 → 5 — done, gardenfit5 `scrollBracket` (plate and screws, flat-bar arm with its curl, the scroll, S-hooks), `solarLantern` (ring, cap with the solar cell, posts round frosted glass), `basketFrame` (rim and ribs, chains of links to a ring); the trailing flowers hang on stems (2.31.194)
- [x] Table tennis table (top, lines, frame, legs, net, posts, score stand) — garden.js table tennis block — 2 → 5 — done, `pingPongTable`: edged top and lines, aluminium trim, folding undercarriage, braces, wheels, net clamps and mesh (2.31.169)
- [x] Sun loungers with towels — gardenprops.js `lounger` — 4 → 5 — done, rubber feet, rivets at the joints, the notched prop rack, a fringe on the towel (2.31.180)
- [x] Can and magazine between the loungers — garden.js lounger lines — 1 → 5 — done, `drinksCan` and `magazine` (2.31.169)
- [x] Bird bath with robin — gardenprops.js `birdBath` — 4 → 5 — done, moss on the foot and rim, a ripple and a leaf on the water, a moulding under the bowl, the robin's eyes and wing (2.31.180)
- [x] Gnome — gardenprops.js `gnome` — 4 → 5 — done, buttons, rosy cheeks, eyebrows, mitten thumbs, chipped paint, moss on the base (2.31.180)
- [x] Football — gardenprops.js `football` — 4 → 5 — done, stitched seams round the patches, the valve, a grass stain (2.31.180)
- [x] Solar lights along the stones — garden.js solar lights loop — 2 → 5 — done, `solarLight`: stake, body, panel, frosted head (2.31.169)
- [x] Lawnmower — gardenprops.js `lawnmower` — 4 → 5 — done, pull-start cord and grip, height levers, hubcaps, folding knobs, deck vents (2.31.180)
- [x] Watering can — gardenprops.js `wateringCan` — 4 → 5 — done, the rose's holes, a stay to the spout, moulding lines, a rim round the filler (2.31.180)
- [x] Wheelbarrow — gardenprops.js `wheelbarrow` — 4 → 5 — done, tyre tread and valve, bolt heads, ribbed grips, rust at the rim's corners (2.31.180)
- [x] Garden tools against the garage — gardenprops.js `gardenTools` — 4 → 5 — done, rivets through the sockets, mud on the spade and fork, a worn band on the shafts (2.31.180)
- [x] Incinerator (rust, air holes, lid, chimney, straw) — garden.js incinerator block — 3 → 5 — done, rusty steel (was tagged as wood), swaged bead rings, a rolled hem, drop handles, seam rivets, a bail on the lid (2.31.180)
- [x] Butterflies — garden.js `flutter` — 2 → 5 — done, gardenfit5 `wingTex` (cabbage white, brimstone, comma, common blue painted on one picture: one material instead of seven) and `wingGeo` (fore and hind wing outline; the body and antennae merged along the hinge, so still two draws each); they fly level and flap up and over (2.31.196)
- [x] Neighbours' houses over the fences, trees beyond — garden.js world block — 2/1 → 5 — done, gardenfit5 `farHouse` (weathered walls, gables now in the merged furniture (10 meshes fewer), tile courses, ridge tiles, fascia and soffit, gutter and downpipe, chimney with flashing, oversailing course and pots, uPVC windows with sills, curtains or blinds, aerials) and `conifer` (barked trunk, root flare, tiers of drooping sprays, the leader) (2.31.196)

## Garage (outside) and the shed
- [x] Garage walls, pebbledash, brick plinth — garden.js garage block — 3 → 5 — done, gardenfit5 `tintedSheet` + `weathering` (pebbledash and brick with rain streaks under the gutter, algae by the downpipe shoes, splash-back dirt and runs under the sill ends painted into them), `dpc`, `bellBead` over the plinth, `arris` corners and reveals; the walls butt instead of crossing (2.31.192)
- [x] Felt roofs, fascia, gutter, downpipes — garden.js garage block — 1 → 5 — done, gardenfit5 `feltRoof` (mineral felt in strips with lap beads, welted drip trims, two bitumen-edged patches, lichen, moss along the low edge, a lost tennis ball), `fasciaBoard` (moulded, with soffits), the store's deck in narrow boards so it stretches with it (2.31.192)
- [x] Garage door leaf, frame, threshold — garden.js `leaf`, frame line — 1 → 5 — done, gardenfit5 `ledgedDoor` (boards, ledges, braces, T-hinges, thumb latch, rim lock, chipped paint, grime), `doorCasing` (stop beads, butt hinges, keep, oak threshold, weather bar); the loo's door the same (2.31.192)
- [x] Outside light, meter box, air bricks, tap — garden.js garage outside block — 1/2 → 5 — done: a caged `bulkhead` light, a `meterBox` with its window, lock and duct, terracotta `airBrick`s in the plinth, a brass `outsideTap` with a hose connector (2.31.174)
- [x] Hanging baskets on brackets — garden.js garage outside block — 2 → 5 — done, `hangingBasket`: scrolled brackets, chains, wire basket with liner, trailing flowers (2.31.174)
- [x] Stains, crack, moss — garden.js garage outside block — 2 → 5 — done, stains painted into the pebbledash (`weathering`), a jagged `crack` from the loo window with a pale lip, `moss` cushions with spore stalks along the plinth's foot (2.31.192)
- [x] Store window at the back — garden.js `glaze('x', ZB …)` — 2 → 5 — done, moved out from behind the shed (it was buried in it); `windowUnit`, and a store you can see into (gardenfit5 `storeInside`: floor, shelves of tins, pots, compost, a deckchair, a bike wheel on a nail); the shed's front gable no longer pokes into the store (2.31.192)
- [x] Shed: clapboard, gables, felt roof, bargeboards, window, door, hinges — garden.js shed block — 2 → 5 — done, `shedTrim`: corner boards, bargeboards with finials, a white window frame and sill on the wall, a ledged door with T-hinges, hasp and padlock (2.31.172); rebuilt as a walk-in shed (2.31.272, gardenfit7: `docs/maps/garden_overhaul.md`): framed and clad board by board, the door open on a brick, a potting bench, tools, shelves and storage inside, its own light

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
- [x] Grimy walls, damp patches, ceiling — garden.js loo block — 2 → 5 — done, gardenfit5 `dampSkin` (rising damp to a wavy tide mark with a salt line, blooms, mould from the top corners, grime low down), `flake` (paint gone to the brick), `joistCeiling` (joists, deck boards, wall plates) (2.31.192)
- [x] Frosted window, frame, sill — garden.js loo block — 2 → 5 — done, `windowUnit` (painted timber, a top opener, sloped sill, window board) round one frosted pane (2.31.192)
- [x] Toilet pan and seat — garden.js loo block — 1 → 5 — done, `looPan`: pedestal, bowl, water, seat, the lid up against the flush pipe (2.31.169)
- [x] High-level cistern, brackets, flush pipe, chain, pull — garden.js loo block — 2 → 5 — done, gardenfit5 `cisternWorks`: cast bearers with scrolls, the flush pipe in clips with its outlet nut and a rubber cone into the pan, the lever on its boss, a chain of alternating oval links, a china pull with a blue band (2.31.192)
- [x] Ladder — garden.js loo block — 1 → 5 — done, `ladder`: aluminium stiles, ridged rungs, rubber feet, end caps (2.31.172)
- [x] Loo rolls, bucket, broom, cobweb, bare bulb — garden.js loo block — 1 → 5 — done: `looRoll`, `mopBucket`, `broom`, `cobweb` (into the room), `bareBulb` (rose, flex, holder, filament) (2.31.172)

## The cabin
- [x] Walls (clad outside, boards inside), plinth, floor — garden.js cabin block — 3/1 → 5 — done, gardenfit4 `cabinShell` (chamfered plinth, splash band, corner boards, drip boards, quadrant skirting, door bar) (2.31.185)
- [x] Front window, nets, sill — garden.js cabin front — 2 → 5 — done, gardenfit4 `cabinWindow` (trim, drip cap, net wire on cup hooks) (2.31.185)
- [x] Double doors (panels, glazing bars, hinges), frame, threshold — garden.js cabin front — 3 → 5 — done, gardenfit4 `cabinDoors` (lined frame, stops, oak sill with weather bar, beaded panes, fielded panels, lever, drop bolt) (2.31.185)
- [x] Floral curtains, tie-backs, doormat, paving slabs — garden.js cabin front — 2/1 → 5 — done, gardenfit4 `cabinCurtains` (pleated cloth, pole, rings, tassels), `doormat`, `pavingSlab` (slabs no longer stretched) (2.31.185)
- [x] Security light — garden.js cabin front — 1 → 5 — done, gardenfit4 `floodlight` (2.31.185)
- [x] Diamond lattice panel and posts — garden.js lattice block — 3 → 5 — done, gardenfit4 `lattice` (framed, nailed, posts on soil or spurs) (2.31.185)
- [x] Terracotta pot at the corner — garden.js after the lattice — 1 → 5 — done, gardenfit `flowerPot` with soil and a spiky plant (2.31.185)
- [x] Boarded ceiling, ridge beam, ties, wall plates — garden.js cabin ceiling — 2 → 5 — done, gardenfit4 `cabinCeiling` (plates on the side walls, ties split at the partition) (2.31.185)
- [x] Roof, scalloped bargeboards, finial — garden.js cabin roof — 3 → 5 — done, gardenfit4 `cabinRoof` (felt laps, drip trim, ridge capping, bargeboards under the slab, turned finial) (2.31.185)
- [x] Spare room table — kit.js `Kit.table` (garden: gardenfit.js) — 2 → 5 — done, gardenfit `table` (2.31.163)
- [x] Spare room chair, purple chair, black chair — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [x] Big cupboard along the back — garden.js spare room — 1 → 5 — done, `cabinet` (2.31.163)
- [x] TV wall: studs, plywood, socket, consumer unit, cable — garden.js TV wall block — 2 → 5 — done, gardenfit4 `tvWall` (noggins, screws, plug and lead, consumer unit on a backboard, fused spur, clipped cable) (2.31.185)
- [x] Wall TV — furniture.js `tv` (wall) — 3 → 5 — done, furniture.js `tv` (2.31.163)
- [x] Dartboard cabinet, doors, chalkboards, chalk, oche — garden.js darts block — 2 → 5 — done, gardenfit4 `dartCabinet` (moulded carcass, framed doors, chalk trays, knobs, hinges, raised oche) (2.31.185)
- [x] High table for the darts — kit.js `Kit.table` round (garden: gardenfit.js) — 2 → 5 — done, gardenfit `table` round (2.31.163)
- [x] Cabin sofa with throw — furniture.js `sofa` — 4 → 5 — done, furniture.js `sofa`, fringed throw (2.31.163)
- [x] Cream armchair — furniture.js `sofa` — 4 → 5 — done, furniture.js `sofa` (2.31.163)
- [x] Round table — kit.js `Kit.table` round (garden: gardenfit.js) — 2 → 5 — done, gardenfit `table` round (2.31.163)
- [x] Black stool — garden.js stool line — 1 → 5 — done, gardenfit4 `barStool` (2.31.185)
- [x] Grey coffee table, phones, card machine, marshmallow bowl, lightbox — garden.js coffee table block — 1/2 → 5 — done, gardenfit4 `coffeeTable`, `phone`, `cardMachine`, `sweetBowl`, `lightboxCase` (2.31.185)
- [x] Fluffy rug — garden.js `fluffTex` — 3 → 5 — done, `fluffTex` plus a bound edge (gardenfit4 `rugEdge`) (2.31.185)
- [x] The mess (cans, bottles, pizza boxes, crisps) — clutter.js — 4 → 5 — done, clutter.js ring pulls, crimped crown caps, pizza boxes with lips, vents and flaps (2.31.185)
- [x] Bin, beer crates, bin bags — garden.js mess block — 1/1/2 → 5 — done, gardenfit4 `pedalBin`, `crate` (bottle cells), `binBags` (knotted) (2.31.185)
- [x] Festoon lights, fairy lights, LED strip — garden.js lights block — 3 → 5 — done, gardenfit4 `festoonHolder`, cup hooks, `ledChannels` on the wall faces (the strip was inside the walls) (2.31.185)

## The front and the street (lewisFront.js)
- [x] Front windows (surrounds, frames, openers, nets, sills) — `win` — 3 → 5 — done, lewisFront `win` (beads and gaskets round each light, pleated nets, openers on friction stays, trickle vents, sill end caps and drip groove, streaks; brick soldier courses on the end house) (2.31.189)
- [x] Front door with fanlight, letterbox, handle, step — door block — 3 → 5 — done, lewisFront `door` (frame, threshold, fielded panels, moulded fanlight with radial bars, letterbox, lever and cylinder, hinges; a bullnosed, worn step) (2.31.189)
- [x] Porch canopy — canopy line — 1 → 5 — done, lewisFront `canopy` (vented soffit, felt with laps, lead flashing, drip trim, fascia, gutter and downpipe, gallows brackets) (2.31.189)
- [x] Hanging baskets by the door — basket block — 2 → 5 — done, lewisFront `basket` (scrolled bracket, wire frame, coir liner, soil, trailing lobelia) (2.31.189)
- [x] Downpipes, meter box, plinth — front lines — 1 → 5 — done, gardenfit3 `downpipeRun` / `pipeRun` with clips (the left one moved off the upstairs window, onto the canopy), a GRP meter box, the plinth with a drip and algae (2.31.189)
- [x] Neighbours: next door, the brick end house, roof, chimneys and pots — neighbours block — 3/2 → 5 — done, the same `win`/`door`/`canopy`; brick chimneys in the house's brick texture with oversailing courses, flaunching, lead aprons and turned pots; ridge and hip tiles, fascia and gutter (2.31.189)
- [x] Front lawns, stepping slabs, path — front gardens block — 1 → 5 — done, `groundPatch` lawns, gardenfit4 `pavingSlab` stepping slabs, a gravel strip with timber edging (2.31.189)
- [x] Front fence (concrete posts, red boards, lattice), the little iron gate — fence block — 3/2 → 5 — done, slotted posts with weathered caps, gravel boards, feather-edge boards, real diamond laths; a wrought-iron gate with spears, scrolls, hinges and latch (2.31.189)
- [x] Wooden side gate and fence — side gate block — 2 → 5 — done, ledged and braced gate with T-hinges and a Suffolk latch, `closeboard` panels and the side fences (2.31.189)
- [x] Block-paved drive, the brown garage and its door — drive block — 3/2 → 5 — done, edging kerb, oil stain, weeds; prefab garage with cover strips, piers, corrugated roof with moss, a ribbed up-and-over door with T-handle, seal and a dent (2.31.189)
- [x] Pavement, kerb, road markings, slab joints — street block — 2 → 5 — done, real slabs on bedding, kerbs in lengths (half-battered), centre dashes, a road gully and a cover (2.31.189)
- [x] Lamp post — street block — 2 → 5 — done, flared base with access door, tapered column, collar, swan neck, lantern with its bowl (2.31.189)
- [x] Parked car — carpark.js `car` — 5 → 5 — done (2.31.150, the pub remodel)
- [x] Wheelie bins on the drive — bins block — 1 → 5 — done, the same `wheelieBin` detail (2.31.180)
- [x] Round bushes, hedges — outdoor.js `leafyBall`, `leafyHedge` — 4 → 5 — done in the shared pass (2.31.205, docs/remodel/shared.md)

## Map audit
Before: 226 garden entries in `tests/mapaudit_known.json` (float 44, gap 42, into 20, overlap 63, through 35, zfight 22).
After batch 1 (2.31.163): 179 (227 listed before, counting a duplicate). Walls keep square edges (`noEase`), so their entries didn't move.
Part 4 (2026-12-04): 2.31.185 (the cabin) 72 -> 56; 2.31.189 (the front and the street) 56 -> 38. The ones fixed were
pruned from the list by hand (never with MAPAUDIT_BASELINE).
Part 5 (2026-12-04): 2.31.192 (garage and loo) 38 -> 14; 2.31.194 (the fences, the lawnmower's safety bar, the rb chair's rust; the incinerator's straw allowed) 14 -> 5.

## What's left after 2.31.196 (part 5, batch 3)
- Rows still below 5 (4): inside wall skins and inside walls; the floors; the front door's inside face and the hall
  window. Round bushes / hedges (outdoor.js) are for the shared pass.
- 5 known audit entries, all the house's inside walls: the kitchen's walls (4.4,y,3.6..8, -0.6,y,2), a gap at 2.2,2,12.
- Budget: garden sun shadow casters 123 of 145 and shadow-map draws 126 of 150 after 2.31.196 (143 / 142 before part 5).

## Part 6 (2.31.201): the last rows
- Every row is at 5 (round bushes / hedges in outdoor.js stay for the shared pass, kit.js `floor` too).
- Map audit: the last 5 known entries fixed (the inside walls stop at the outer walls' faces; the 1cm skin boxes things
  poked through are now flat painted skins; the front door's frame fills its hole); the armchair moved 7cm off the
  short wall it was 6cm into. Garden known list 5 -> 0, nothing allowed for it.
- Budget: sun shadow casters still 123 of 145, shadow-map draws 126 (everything new is in `k.parts`; the floors are
  one mesh each, as before). The garden's own dice (garden.js `rnd`) are untouched: gardenfit6 has its own.

