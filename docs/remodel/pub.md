# Remodel: the pub (the Oysterfleet)

Every item the pub builds, one line each, with its builder (file: function / block), its detail rating before and
now, and its status. This file is how the remodel survives a restart: update it as each item lands, commit with it.

**Detail rating (1–5):**
1. raw boxes / cylinders, one flat colour each;
2. a few sub-parts, flat colours;
3. proper sub-parts and some shaping (turned, rounded), but flat colours or raw edges;
4. real proportions, rounded / bevelled edges, all the sub-parts, a real material (grain, weave, pebble, brushing,
   shine, relief);
5. 4 plus the fine detail: joints, welts, buttons, mouldings, hardware, wear.

**Target: 5 for every item** (the owner, 2026-12-04: no item plainer than the most detailed thing on the map, which
is the remodelled wheelback chair / the food at 5). Walls, floors, ceilings, trims, clutter and outside count too.

**Since 2.31.142 every merged part says what it's made of** (`js/levels/surface.js`): parts built with `sp()` /
`putS()` say so themselves; everything else is guessed from its colour (`guessKind`, the pub's own colours in
`KNOWN` in pub.js), so every box in the pub has at least a material (+1 on items that were flat colour, written as
"material" below). Textured surfaces (brick, tiles, carpet, boards, papers) get a relief from their own pictures
(`reliefFromMaps`). No textures and no draws added.

Status: `todo` · `material (2.31.142)` = only the shared material so far · `done (2.31.x)` = remodelled.

Perf: before (2.31.139) pub 466 draws from the start spot (budget 490); gpumem S&D pub peak 307MB (textures 253MB,
buffers 54MB). 2.31.142: 466 draws; peak 333–341MB (textures 252–261MB, buffers 80MB). 2.31.145: 469 draws; peak 324–331MB (textures 254–259MB, buffers 70–72MB). 2.31.150: 458 draws; peak 344MB (textures 254MB, buffers 89MB). 2.31.156: 456 draws; peak 327MB (textures 250MB, buffers 77MB).

Map audit (`PLACE=pub node run.mjs mapaudit`): no new problems from the remodel; 2.31.156 cut the pub's known list from
797 to 699 (the cars and parasols placed, the reeds out of the stream, the remodelled parts' own fits). The posts that
the half walls run into are allowed (`tests/mapaudit_allow.mjs`).

Sheets: `scratchpad/remodel/pub/` (before / after close-ups per group, `consistency-N.png` per release).

## Seating
- [x] Honey-pine wheelback chair (dormant `chair`) — foods.js `chairGeo` — 3 → 5 — done (2.31.142): saddle seat, splayed turned legs, H stretcher, turned back posts, bent top rail, pierced wheel splat, turned spindles, wedges
- [x] Cream leather bar chair — pub.js `barChair` — 3 → 5 — done (2.31.142): tapered legs on brass ferrules, iron footrest, welted cushion, diamond-tufted dimpled back, shell, stays
- [x] Red leather booth bench — pub.js `bench` — 1 → 5 — done (2.31.142): recessed kick, oak base with bead, welted cushions, channel back, capping rail, end panels
- [x] Gambling-room bar stool — kit.js `Kit.stool` — 2 → 5 — done (2.31.142): domed buttoned seat, welt, trim ring, turned column, foot ring on spokes, domed base
- [x] Staff-room chair — kit.js `Kit.chair` — 2 → 5 — done (2.31.142): shaped seat, turned splayed legs, stretchers, bent rail, turned spindles, posts
- [x] Beer-garden picnic bench — pub.js garden `bench` — 3 → 5 — done (2.31.150): every board real wood with its grain along it, galvanised bolts in metal
- [x] Beer-garden round table with curved seats — pub.js garden `roundT` / `arcSeat` — 3 → 5 — done (2.31.150): grain on every board, metal bolts
- [x] Restaurant chairs / banquettes — oysterRestaurant.js `chair` — 2 → 5 — done (2.31.182): a dished seat, turned front legs, raked back legs, turned stretchers, a shaped apron, the curved top rail tapering to its ends, a mid rail with slats, a tie-on seat pad with a button and ties (one chair per wood colour, every chair an instanced copy: the detail costs no memory per chair)

## Tables
- [x] Dark oak pub table — pub.js `tableTop` / `table` — 2 → 5 — done (2.31.142): rounded varnished top, cove lip, four apron rails with beads, tapered chamfered legs, top blocks, glides
- [x] Small two-seater (cross foot) — pub.js `smallTable` — 2 → 5 — done (2.31.142): turned cast column, collar, arched cross foot with pads
- [x] Tall poseur table — pub.js `tallTable` — 3 → 5 — done (2.31.142): rounded-edge top, cove under it, domed cast base with pads
- [x] Table dressing: beer mats, salt & pepper, cutlery pot, tent card — pub.js `tableTop`, `tentCard`; foods.js `beermatGeo`, `condimentGeo` — 2 → 5 — done (2.31.182): beer mats of pulp board with a printed border, panel and a star roundel; squeeze bottles (shoulder, label band, flip cap, nozzle), a vinegar bottle with a screw cap, glass salt and pepper with the salt or pepper in them under chrome dome caps with holes
- [x] Staff-room table — pub.js staff room block — 1 → 5 — done (2.31.150): laminate top with an edge band, two steel pedestals on splayed feet with glides

## The bar
- [x] Bar counter: carcass, raised & fielded panels, plinth — pub.js `counter` — 3 → 5 — done (2.31.145): raised and fielded panels with ovolo frames, plinth
- [x] Bar top, nosing, drip mats — pub.js `counter` — 2 → 5 — done (2.31.145): glossy rounded nosing with a cove moulding under it
- [x] Foot rail, posts, brackets — pub.js `counter` — 2 → 5 — done (2.31.145): brass rail with ball ends, flanged posts, collars, round brackets
- [x] Underbar: fridges, keg bays, sink, ice well, cupboards, speed rail, racks — pub.js `counter` — 3 → 5 — done (2.31.156): brushed steel top with a marine edge, framed doors with raised panels and bar handles on stand-offs, framed fridge doors, real kegs with couplers, a sink with a strainer and swan-neck tap, nonic pint glasses draining on the mat
- [x] Counter corner joints — pub.js `joint` — 2 → 5 — done (2.31.178): every fill with its material (oak, polished top, steel), the plinth carried round, the brass foot rail drawn once the corners are known (`drawRail`) and bent round on its own post, ball ends only at the two open ends
- [x] Beer fonts — pub.js `font` — 2 → 5 — done (2.31.145): T-bar font, taps with handles, brand-less badges with rims, grilled drip tray
- [x] Hand pumps with clips — pub.js `pump` — 2 → 5 — done (2.31.145): brass flange, turned wood handle, pump clip, swan neck
- [x] Till — pub.js after `pump` — 1 → 4 — done (2.31.145): EPOS screen on a stand, cash drawer, card reader
- [x] Drip trays, glass stacks, shakers on the top — pub.js `garnish` — 2 → 5 — done (2.31.178): garnish tray with six wells and a smoked lid propped open, lemon and lime slices (rind, flesh, segments), a Boston shaker (tin with a rolled rim, the glass upside down in it), a Hawthorne strainer
- [x] Back bar: counter, fridges, metro tiles, optics, arched panelling, brick piers — pub.js `backBar`, `bottleFridge`, `fieldDoor`, `well`, `bottle` — 3 → 5 — done (2.31.178): recessed plinth, bottle fridges (moulded door frames, gaskets, handles on stand-offs, hinges, louvred kick, wire shelves, lit back, LED strip, read-out), raised-and-fielded cupboard doors with brass knobs, a polished top with a bullnose and cove cut round the wells, chrome tile trims, an oak optics rail, optics in clips with measures, valves and push bars, moulded elliptical arches with keystones, shelves on scrolled brackets, stone caps and bases on the brick piers
- [x] Back-bar spirit bottles (dormant `spirit`) — foods.js `spiritGeo` — 2 → 5 — done (2.31.178): turned glass with a kicked base and rolled lip, labels with printed bands, neck labels, ribbed screw caps with tamper rings; the whisky square with bevelled corners and a gilt seal; wine with foil capsules
- [x] Underbar bottles (instanced) — pub.js `drawBottles` — 2 → 5 — done (2.31.145): turned bottles with labels and caps (3 instanced draws)
- [x] Back-bar fit-out: sinks, washer, ice, bin, mixers, racks, till — pub.js `well`, `washerFront`, `backBarKit` — 2 → 5 — done (2.31.178): a double sink let into the top (rim, bowls, wastes with strainers, a swan-neck mixer), the glass washer built in (door, window, racked glasses, display, buttons, handle), an ice well with cubes and a scoop, cordials with speed pourers, a slotted glass rack with handholds, folded and draped bar towels with stripes and fringe, the EPOS till (drawer, screen on a stand, printer and roll, card reader), a ribbed bottle bin
- [x] Glass washer station — pub.js glass-washer block — 2 → 5 — done (2.31.156): steel top with upstand and marine edge, door with window, display and buttons, handle on stand-offs, racked pints inside, cupboards, feet, ribbed mat, dirty pints with dregs
- [x] MONSTER fridge — pub.js `monsterFridge` — 3 → 5 — done (2.31.178): cabinet on levelling feet, louvred kick, LED strips, wire shelves with price strips and tags, necked cans with rims and ring pulls, two doors in moulded frames with gaskets, bar handles on stand-offs, hinge pins, a header box with chrome trims. The coffee counter under the machine is an oak cabinet now (fielded doors, knobs, a polished top), clear of the underbar and the wall
- [x] Coffee machine and counter — pub.js after the MONSTER block — 1 → 5 — done (2.31.145): espresso machine: group heads, portafilters, steam wands, gauges, cup rail
- [x] Bar snacks (crisp boxes, trays, radio) — pub.js `barSnacks` — 2 → 5 — done (2.31.178): display boxes with sloped sides and corrugated cut edges, printed headers and lids, packets standing in them; pressed trays with rolled rims and a cork mat; the radio's leatherette case, chrome face ring, ridged knobs, strap handle on lugs, feet and a telescopic aerial
- [x] Ale board on a post — pub.js ale board block — 1 → 5 — done (2.31.178): blackboard in a moulded oak frame, chalk ledge with chalk, brass plate with bolts, turned oak post on a cast-iron foot
- [x] Bar canopy — pub.js `fascia` — 2 → 5 — done (2.31.178): oak capping with a bead, a coved cornice at the ceiling, scrolled brackets; the soffit stops at the walls' faces

## Lighting
- [x] Ribbed glass globe pendants — pub.js `globe` — 3 → 5 — done (2.31.145): ceiling rose, braided flex, spun copper gallery, 8 ribs, band, finial
- [x] Recessed downlights — kit.js `Kit.lamp` (`'down'`) — 2 → 4 — done (2.31.145): bevelled trim ring, reflector
- [x] Antler chandeliers — pub.js `antler` — 3 → 5 — done (2.31.145): candle cups with drip pans
- [x] Green pendants — pub.js `greenPendant` — 2 → 5 — done (2.31.145): enamel billiard shade, rolled rim, white inside, brass gallery, ceiling cup
- [x] Wall sconces — pub.js `sconceGlow` + callers — 2 → 5 — done (2.31.145): turned backplate, flared shade with a brass rim
- [x] Table candles — pub.js candles block — 2 → 5 — done (2.31.145): church candle with a melted dip and wick, ribbed glass holder, brass dish
- [x] Back-bar arch lamps, DJ light bar — pub.js `backBar`, `djBooth` — 2 → 5 — done (2.31.182): the whole DJ booth: a console on a recessed plinth with aluminium trims and a pink LED kick, turntables (feet, strobe-dotted platters, grooved records, S tone arms with counterweights, headshells, buttons, target lights, pitch faders), the mixer (knobs with pointers, faders, crossfader, LED meters), headphones, monitor speakers (corner caps, woofers with trim rings and screws, horn tweeters, ports), a truss hung on wires with par cans in yokes
- [x] Garden lamp posts — pub.js `lampPost` — 2 → 5 — done (2.31.156): fluted cast base, tapering column with collars, crossarm with scrolls, lanterns with caps, glass and frames
- [x] Car-park lamp posts, the red lamp — carpark.js — 2 → 5 — done (2.31.195): a cast base with flange bolts, a tapering column with collars and a cap, an arm on a curved brace, a rounded head with its rim over the lit diffuser

## Walls, floors, ceilings and trims
- [x] Plan walls, lintels, dark door frames — pub.js `WX`, `WZ`, `WD`, `lintel` — 1 → 5 — done (2.31.167): bevelled oak linings, a mitred moulded architrave on both faces on plinth blocks, a brass threshold strip with screws; the restaurant side's architrave sits on its panelling
- [x] Wall dressing: skirting, anaglypta dado, dado rail, damask, cornice — pub.js wall-dressing block — 3 → 5 — done (2.31.167): moulded runs (torus skirting, rounded dado rail, picture rail, coved cornice) stopping at the architraves, the papers as skins carried over the doorways, brass wall lamps with pleated shades
- [x] Tongue-and-groove panel walls — pub.js `panelWall` — 3 → 5 — done (2.31.167): moulded capping, skirtings both faces, dark posts, a boxed-in bulkhead over
- [x] Half walls with brass rail — pub.js `halfDress` — 2 → 5 — done (2.31.167): moulded capping, skirtings, fielded panels in moulded frames both faces, turned brass stanchions, a tube rail with ball ends
- [x] Raised-area riser and steps — pub.js raised block — 2 → 5 — done (2.31.167): bevelled riser across the step, bullnosed edge, a tread with a brass L-nosing, anti-slip grooves and screws
- [x] Brick pillars — pub.js `pillar` — 3 → 5 — done (2.31.167): a stepped moulded capital and stone plinth (flat-faced square mouldings), up/down drum lights on brass backplates with rings and lenses
- [x] Dark posts — pub.js posts — 1 → 5 — done (2.31.156): stop-chamfered posts with plinth blocks and moulded caps
- [x] Oak beams, cream bulkheads — pub.js `bulkhead` — 2 → 5 — done (2.31.167): tongue-and-groove casing, rounded oak beam with beads both edges, a cove where it meets the ceiling; runs stop at the walls, the pillar and the brick telly wall
- [x] Floors: carpet, slate, quarry tiles, stone, concrete, boards — kit.js `floor`, pub.js `flr` — 2 → 5 (kit.js floor) — done in the shared pass (2.31.205, docs/remodel/shared.md); pub.js `flr` and its woven carpet picture are the pub's own
- [x] Ceilings — pub.js ceiling block — 1 → 5 — done (2.31.167): stippled plaster with swirls (relief), ceiling roses with bead rings and a leaf boss under the pendants, smoke alarms (vents, test button, red light), air-conditioning cassettes (louvres, grille), a loft hatch; downlights kept clear of walls, bulkheads and the restaurant
- [x] Windows into the conservatory, leaded lights — pub.js `winWall`, `CONS_WIN` — 2 → 5 — done (2.31.167): fielded panelled half wall, bullnosed sill, bevelled mullions, transom, glazing beads, leaded arches; the conservatory's uPVC frames with beads, lever handles, trickle vents, a drip bar, a rounded inside sill and an architrave
- [x] Doors: front, back (half glazed), toilets, kitchen — pub.js — 2 → 5 — 2.31.167: back door 5 (frame in the opening on the threshold, architrave, panelled half-glazed leaf with beads, kick plate, push bar, hinges, closer, door stop); front doors bevelled, opening outwards, closers outside; office door with handle, keyhole, hinges. 2.31.193: the toilet and kitchen doors have leaves, standing open on their hinges (oak, raised-and-fielded panels with ovolos, brass kick and push plates, levers on roses; the kitchen's white with a porthole and steel plates)

## Decor and fittings
- [x] Fruit machines — pub.js `machine` — 3 → 5 — done (2.31.145): rounded cabinet, inset side panels, brass payout tray, chrome lever in a boss
- [x] Big TVs — pub.js `tv` — 1 → 5 — done (2.31.145): slim bezel, deeper back, wall bracket, chin strip, standby light
- [x] Framed pictures — pub.js `pictureAt` — 2 → 5 — done (2.31.167): bevelled gilt frame and fillet, hung on chains from picture-rail hooks, a brass picture light (backplate, swan neck, hood with end caps)
- [x] Mirror, clock, dartboard, fire — pub.js toilets `sinks`, kitchen — 2 → 5 — done (2.31.182): the toilets' mirrors in brushed-steel frames on chrome caps; the kitchen clock in a black case with a chrome bezel and a boss (there is no dartboard or fire in the pub any more)
- [x] DJ booth: decks, mixer, speakers — pub.js DJ block — 1 → 5 — done (2.31.145): aluminium edge, turntables (platter, record, arm, pitch fader), mixer, woofers, tweeter
- [x] Fig tree, potted plants — outdoor.js `figTree`, `pottedPlant` — 3 → 5 — done (2.31.195): glazed pots turned with a foot and a rolled rim in their own colour, saucers, soil with bark chips (fronds, leaves with midribs and the braided fig already there)
- [x] White dresser, console table — pub.js `dresser` — 2 → 5 — done (2.31.182): a painted base on a plinth (drawers with cup handles, raised-and-fielded doors, a moulded top), the rack (shaped sides, tongue-and-groove back, shelves with lips and plate grooves, a cornice) with plates and mugs on hooks, an oak menu box with menus, a pump bottle of hand gel, the telly in a slim bezel on its wall plate; the wall light that sat in front of the telly moved along
- [x] Booking podium, coat hooks, coats, door mat — pub.js `waitSign`, `coatRack`, `brollyStand` — 2 → 5 — done (2.31.182): the "please wait" sign on a turned brass pole and cast foot in a gilt frame; a coir mat in a rubber border; the waiting bench is a booth bench like the bar's, the photos over it in moulded frames on chains; a moulded coat board with brass double hooks, a hat shelf on scrolled brackets, coats with sleeves, cuffs, collars or hoods, lapels, buttons and holes, pocket flaps and hanging loops, a fringed scarf, a flat cap, a bobble hat, a brolly; a spun-brass umbrella stand
- [ ] Signs (labels) — kit.js `label` — skip (flat printed signs)

## Kitchen, toilets, staff and back rooms
- [x] Kitchen — pub.js kitchen block — 2 → 5 — done (2.31.193): steel units on square legs with bullet feet, rolled-edge tops and upstands, pressed doors with pulls on stand-offs; a six-burner range (cast pan supports, knobs, oven with a towel rail), griddle and chargrill, twin fryers with open tanks, oil and wire baskets on a hanger, a bain-marie, a canopy with baffle filters, duct and fire suppression; wash-up with a pass-through dishwasher on its columns, racks of glasses and plates, a hand basin; fridges with shelves of food, a chest freezer, the pass with heat lamps, ticket rail, plates, bell and cutlery caddy; wire racking stocked to the top; island with knife block, gastronorm trays and a pan rack; salamander on wall brackets, combi oven on its stand, knife magnet, stick blender, fly killer, bins, mop bucket, wet-floor sign, extinguisher and fire blanket. Its hot glows are one draw.
- [x] Toilets: cubicles, toilets, sinks, urinals, dividers, dryers — pub.js `cubicles`, `toilet`, `sinks`, `urinal`, `divider`, `dryer` — 2 → 5 — done (2.31.150): close-coupled toilets (cistern, push button, shaped pan, seat, raised lid on hinges, valve), vessel basins with mixer taps on a stone top over shaker doors, hand dryers, chrome cubicle feet, headrail, levers, VACANT indicators, coat hooks, loo rolls, grab rails on flanges, urinal grates
- [x] Staff room: table, lockers, sofa, counter — pub.js staff room block — 1 → 5 — done (2.31.150): lockers (vents, number plates, handles, padlocks, plinth), kettle counter (doors, handles, wood worktop, kettle, mugs, coffee jar), a cushioned sofa with rolled arms
- [x] Back room: kegs, crates — pub.js `racking`, `gasPanel` — 2 → 5 — done (2.31.182): pallet racking (slotted uprights on base plates tied to the wall, box beams, wire decks), bottle crates (slotted walls, hand holds, divider grid, bottles with crown caps), taped cardboard cases with printed panels and hand holes; the gas board on stand-offs (regulators, gauges with dials and needles, knobs, a manifold), the gas lines in a steel tray

## Outside
- [x] Deck, railings, lattice, footbridge — pub.js garden block, `railPart` — 2 → 5 — done (2.31.195): footbridges rebuilt (boards on three stringers, a bearer and piles in the water, railings with capped posts, a rounded handrail, bottom rail and balusters); the trellis under the hedges (capped posts, capping and bottom rails, diamond laths both ways); the river deck's step (bearer, riser, treads), fascia and nosing. (Railings 2.31.187.)
- [x] Parasols — pub.js `parasol` — 2 → 5 — done (2.31.195): ribs, stretchers and rib tips under the open canopy (two-sided now: it was invisible from under it); a furled one's tie strap, finial and rib tips. (2.31.150: sagging panels, valance, finial, pole, crank, runner, hub.)
- [x] Barrels — pub.js `barrel` — 3 → 5 — done (2.31.156): twenty staves each its own shade, hoops riding the bulge with rivets, a round top with a rounded edge
- [x] Octagonal outdoor bar — pub.js `outdoorBar` — 2 → 5 — done (2.31.187): a platform with a nosing, plinth blocks, chamfered posts with capitals carrying a solid octagonal ring beam, knee braces, a balustrade either side of the open front, panelled counters (raised panels, a thick rounded top, a drip shelf) under roller-shutter boxes, beer fonts, the back counter with bottles; trees round the garden have a lathe trunk with a root flare and boughs growing out of it; two timber planters (posts with ball finials, boards, capping, soil, leafy plants, flowers on stems)
- [x] Smoking shelter — pub.js garden block — 2 → 5 — done (2.31.195): a timber frame (posts on steel shoes, beams, sloping side rails, a purlin), shiplap boarding inside on three sides, a corrugated roof with a fascia, a box gutter and a downpipe; stools with turned seats, splayed legs, foot rings and backs; a poseur table with an ashtray; a steel cigarette bin; a bulkhead light
- [x] Cars — carpark.js `car` — 3 → 5 — done (2.31.150): bonnet and tumblehome, raked screens, rubber seals, wraparound bumpers with chrome, grille slats, lamps with reflectors and indicators, tyres with sidewalls and tread, alloys with spokes, nuts and caps, exhaust, fuel flap
- [x] Barrier, ticket machine, bins, bottle bank, trolley — carpark.js — 2 → 5 — done (2.31.195, 2.31.198): barrier (cabinet on a plinth with door and vents, hub, counterweight, a tapered banded arm merged into the level: nine draws fewer), ticket machine (hood, screen, buttons, card reader, slot), wheelie bins (rim, ribs, trunnions, domed lid with grips, castors, push bar), bottle bank (holes with brush seals, lifting mushroom). trolley (2.31.198): a wire basket (rolled rim, side and end wires, grid floor), tube chassis, swivel castors, a bottom tray, the red handle grip and coin lock
- [x] Pub sign, boards, planters, low walls — carpark.js — 2 → 5 — done (2.31.195): sign posts on plinths with moulded caps, rounded rails, a gilt edge round the name board, the boards hung on hooks one under another; the VACANCIES board's capped posts; coping with rounded edges, sleepers two high; planters with a coping frame, soil, bark chips and a palm (trunk and folded arching blades)
- [x] Exterior: brick, boarding, roofs, gutters, windows, porch — oysterExterior.js — 3 → 5 — done (2.31.202): relief from normal maps drawn with each picture (raked mortar and worn brick arrises, feather-edged weatherboards with their laps, cambered lapped tiles), one per picture shared by every wall that shows it (surface.js reliefFromMaps; the duplicate brick pictures gone: 8MB less); roofs built once every block is known so eaves, gables and ridges stop where they meet another block; half-round gutters (the right way up now) with beaded edges, stop-ends and brackets, white soffits, lapped half-round ridge tiles, beaded bargeboards with turned finials, black corner boards; the porch: dwarf walls with rounded copings, an oak frame (posts with bases, plates, head beam, knee braces), rafters and a ridge board under the tiles, panelled glazed doors, a lantern on a rod, window boxes and hanging baskets hung properly. (2.31.198: windows, downpipes.)

**Left after part 4 (2.31.198, 2026-12-05):** the exterior (row above) is at 4; floors and signs stay the shared pass. Map audit: the pub's
known list is down from 276 to 166 (kitchen, garden, car park and pipes fixed; three allowlisted with reasons). What's left is mostly
the restaurant building (oysterRestaurant.js: wall dressing, sconces and partitions meeting walls), the exterior's walls and roofs
meeting the pub's (oysterExterior.js), the terraces' gardens (outdoor.js `terrace`), the car-park pavement against lamp posts and
walls, and a few in the pub (bottles on the back bar, the disabled toilet's rails, the conservatory). Each needs a fix, or an
allowlist entry with its reason; don't baseline them away.

**Part 5 (2.31.202–2.31.204, 2026-12-05): the remodel is finished.** The exterior is at 5, and the pub's map-audit known list is
empty (166 → 0): the restaurant's beams, wine wall, cubicles, vanities, kitchen and plants; the bar's carcass, back counter, toilet rails,
windows, booths, lantern upstand, garden doors and fascia; the car park's walls, kerb, lamp posts and bus stop; the terraces' gardens
(no extension, shed or trampoline where the garden is too short for one; patios no deeper than the garden). Allowlisted with reasons:
open lamp drums, beams through the cornice, copings and plinths bonded into the walls they meet, the cold room off its skirting, the
double yellow lines, the corner fridge's bottles, the terraces' two-sided brick (hidden party walls). Potted-plant fronds are made
through `pottedPlantLeaf` (outdoor.js) so the audit treats them as foliage, as it already meant to.

## The AAA pass (2026-12-06/07, the owner's `AAA_Map_Overhaul.md`; report: `docs/maps/pub_overhaul.md`)
- [x] Frame time — `js/levels/sightlines.js` (new) — done (2.31.271): the outside only drawn through the openings that show it, the
  inside only through the same from outside; a quarter of the triangles left out over 1095 views, the picture the same
  (`tests/sightlines.test.mjs`).
- [x] Tables lived in — `pubDress.js` `dressTable` — done (2.31.276): each table's own state (wiped, set, just left, still going), real
  glasses with the drink seen through them, rings, a spill, scratches, receipts, napkins.
- [x] Chairs and stools — pub.js `pubChair`/`shiftChairs`, the stools after the slate floor — done (2.31.276): pulled out or tucked in
  at different angles, only where no way through is narrowed and the floor under them is level; stools at uneven spacing,
  off the serving spots.
- [x] Fridges — `pubDress.js` `stockShelf`, `fridgeGlass` — done (2.31.276): each stocked its own way, smudged glass; the underbar
  fridges' shelves full depth; the MONSTER fridge's cans with no food spots in among them (`room.foodKeepOut`).
- [x] Real brands on the bar — `pubDress.js` `BADGES`, `CLIPS`, `RUNNERS` — done (2.31.276).
- [x] Walls: posters, sockets, switches, radiators, extinguishers, a call point, the dartboard, framed shirts — `pubDress.js` — done (2.31.276).
- [x] Wear: carpet paths, the bar top — `pubDress.js` `floorWear`, `barTopWear` — done (2.31.276).
- [x] Signs that ran off their pictures (glass washer, radio dial, crisp lids) — pub.js — done (2.31.276, `tests/signfit.test.mjs`).
- [x] Graphics memory back under budget — pub.js `LABEL_PPM`, carpark.js `twinLabel`, perf.js `skylinePack` (the pub only) — done (2.31.276).
