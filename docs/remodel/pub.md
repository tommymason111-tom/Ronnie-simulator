# Remodel: the pub (the Oysterfleet)

Every item the pub builds, one line each, with its builder (file: function / block) and status. This file is how the
remodel survives a restart: update the status as each item lands, commit with it.

Status: `todo` · `wip` · `done (2.31.x)` · `skip (why)`.

**How items are detailed (2.31.140 on):** `js/levels/surface.js`. Every merged furniture part can carry a `surf`
attribute (what it's made of: wood, fabric, leather, metal, glaze, paint, stone; how glossy; which way the grain
runs). The kit's merged meshes draw with one shared Phong material (`surfMat`) that adds the grain / weave / pebble /
brushing, a bump from it and the shine in the shader: no textures, no extra draws. Shapes: `bev` (bevelled box),
`moulding` (a profile run along a length), `turned` (lathe) in the same file.

Perf baseline (before, 2.31.139): pub 466 draws from the start spot (budget 490); gpumem S&D pub peak 307MB
(textures 253MB, buffers 54MB).

## Seating
- [ ] Honey-pine wheelback chair (3 tones, dormant item `chair`) — foods.js `chairGeo` (placed by pub.js `pubChair`) — todo
- [ ] Cream leather button-back bar chair (tall tables, fruit machine) — pub.js `barChair` — todo
- [ ] Red leather booth bench (wall booths) — pub.js `bench` — todo
- [ ] Gambling-room bar stool (red seat, brass) — kit.js `Kit.stool` — todo
- [ ] Staff-room chair (blue) — kit.js `Kit.chair` — todo
- [ ] Beer-garden picnic bench — pub.js garden `bench` — todo
- [ ] Beer-garden round table with curved bench seats — pub.js garden `roundT` / `arcSeat` — todo
- [ ] Conservatory booths / seating — pub.js conservatory block — todo
- [ ] Restaurant chairs / banquettes — oysterRestaurant.js — todo (separate file, after the pub proper)

## Tables
- [ ] Dark oak pub table (top, apron, square legs, feet) — pub.js `tableTop` / `table` — todo
- [ ] Small two-seater on a cross-foot pedestal — pub.js `smallTable` — todo
- [ ] Tall poseur table (round top, turned pedestal) — pub.js `tallTable` — todo
- [ ] Table dressing: beer mats, salt & pepper, cutlery pot, tent menu card — pub.js `tableTop`, `tentCard`; foods.js `beermatGeo`, `condimentGeo` — todo
- [ ] Staff-room table — pub.js staff room block — todo

## The bar
- [ ] Bar counter: carcass, raised & fielded panels, plinth — pub.js `counter` — todo
- [ ] Bar top with rounded nosing, drip mats — pub.js `counter` — todo
- [ ] Foot rail and its posts / brackets — pub.js `counter` — todo
- [ ] Underbar: fridges, keg bays, sink + mixer tap, ice well, cupboards, speed rail, glass racks — pub.js `counter` (underbar block) — todo
- [ ] Corner joints of the counter — pub.js `joint` — todo
- [ ] Beer fonts (T-bars, taps, badges) — pub.js `font` — todo
- [ ] Hand pumps with clips — pub.js `pump` — todo
- [ ] Till / cash register on the bar — pub.js after `pump` — todo
- [ ] Drip trays / glass stacks / shakers on the bar top — pub.js `for (const b of [bar1, bar4])` — todo
- [ ] Back bar: counter, bottle fridges, metro tiles, optics rail and optic bottles, arched panelling, brick piers — pub.js `backBar`, `bottle` — todo
- [ ] Back-bar spirit bottles (dormant `spirit`) — foods.js `spiritGeo` — todo
- [ ] Underbar bottles (instanced) — pub.js `drawBottles` — todo
- [ ] Back-bar fit-out: double sink, glass washer, ice well, bottle bin, mixers, glass racks, till — pub.js block after `backBar` calls — todo
- [ ] Glass washer station (back room) — pub.js glass-washer block — todo
- [ ] MONSTER fridge — pub.js MONSTER block — todo
- [ ] Coffee machine and its counter — pub.js after MONSTER block — todo
- [ ] Bar snacks (crisp boxes, trays, radio) — pub.js `barSnacks` — todo
- [ ] Ale board on a post — pub.js `bar1.at(5.0, -0.3)` block — todo
- [ ] Bar canopy (T&G, grey trim) — pub.js canopy block — todo

## Lighting
- [ ] Ribbed glass globe pendants over the bar — pub.js `globe` — todo
- [ ] Recessed downlights — kit.js `Kit.lamp` (`fit = 'down'`) — todo
- [ ] Antler chandeliers with drum shades — pub.js `antler` — todo
- [ ] Green pendants — pub.js `greenPendant` — todo
- [ ] Wall sconces — pub.js `sconceGlow` + its callers — todo
- [ ] Table candles — pub.js candles block — todo
- [ ] Back-bar arch lamps, DJ light bar — pub.js `backBar`, DJ block — todo
- [ ] Garden lamp posts — pub.js garden `lampPost` — todo
- [ ] Car-park lamp posts, the red lamp — carpark.js — todo

## Walls and trims
- [ ] Plan walls, door lintels and dark door frames — pub.js `WX`, `WZ`, `WD`, `lintel` — todo
- [ ] Wall dressing: skirting, anaglypta dado, dado rail, damask, cornice — pub.js wall-dressing block (`band`, `box`) — todo
- [ ] Tongue-and-groove panel walls with capping, posts, bulkheads, glazed screen — pub.js `panelWall` — todo
- [ ] Half walls with brass rail (raised area, DJ booth) — pub.js HALF block — todo
- [ ] Raised area riser, steps with brass nosing — pub.js raised block — todo
- [ ] Brick pillars with moulded caps and base — pub.js `pillar` — todo
- [ ] Dark posts at wall ends / DJ booth corners — pub.js posts — todo
- [ ] Oak beams / cream bulkheads — pub.js beams block — todo
- [ ] Windows into the conservatory (`winWall`), leaded lights — pub.js — todo
- [ ] Doors: front doors, back door (half glazed, push bar), toilet doors, kitchen door — pub.js — todo

## Decor and fittings
- [ ] Fruit machines (cabinet, chrome trim, buttons, lever, tray) — pub.js `machine` — todo
- [ ] Big TVs — pub.js `tv` — todo
- [ ] Framed pictures — pub.js wall dressing, `paintingTex` — todo
- [ ] Mirror, clock, dartboard, fire — pub.js (`mirrorTex`, `clockTex`, `dartTex`, `fireTex` callers) — todo
- [ ] DJ booth: decks, mixer, speakers — pub.js DJ block — todo
- [ ] Fig tree / potted plants — outdoor.js `figTree`, `pottedPlant` — todo
- [ ] White dresser and console table — pub.js dresser block — todo
- [ ] Booking podium, coat hooks and coats, door mat — pub.js entrance block — todo
- [ ] Signs (labels) — kit.js `label` — skip (flat printed signs: a texture, nothing to model)

## Kitchen, toilets, staff and back rooms
- [ ] Kitchen: steel runs, fridges, range, island, extraction — pub.js kitchen block — todo
- [ ] Toilets: cubicles, toilets, sinks, urinals, dividers, dryers — pub.js `cubicles`, `toilet`, `sinks`, `urinal`, `divider`, `dryer` — todo
- [ ] Staff room: table, chairs, lockers, sofa, counter — pub.js staff room block — todo
- [ ] Back room: kegs, crates — pub.js back room block — todo

## Outside
- [ ] Beer-garden deck, railings (`railX`, `railZ`), lattice, footbridge — pub.js garden block — todo
- [ ] Parasols — pub.js `parasol` — todo
- [ ] Barrels — pub.js `barrel` — todo
- [ ] Octagonal outdoor bar — pub.js garden block — todo
- [ ] Smoking shelter — pub.js garden block — todo
- [ ] Cars (hatch, estate, van; Lewis's smashed one) — carpark.js `car` — todo
- [ ] Car-park barrier, ticket machine, bins, bottle bank, trolley — carpark.js — todo
- [ ] Pub sign, boards, planters with palms, low walls — carpark.js — todo
- [ ] Exterior: brick, boarding, roofs, gutters, uPVC windows, porch — oysterExterior.js — todo
