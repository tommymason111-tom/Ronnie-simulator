# Remodel: Lidl (place `shop`)

Every item the shop builds, one line each, with its builder (file: function / block), its detail rating before and
now, and its status. This file is how the remodel survives a restart: update it as each item lands, commit with it.

**Detail rating (1–5)** (the same scale as `docs/remodel/pub.md`):
1. raw boxes / cylinders, one flat colour each;
2. a few sub-parts, flat colours;
3. proper sub-parts and some shaping (turned, rounded), but flat colours or raw edges;
4. real proportions, rounded / bevelled edges, all the sub-parts, a real material (grain, weave, pebble, brushing,
   shine, relief);
5. 4 plus the fine detail: joints, welts, buttons, mouldings, hardware, wear.

**Target: 5 for every item** (the owner, 2026-12-04: no item plainer than the most detailed thing on the map). The
shop's most detailed things before the remodel: the staff-room chairs (kit.js `Kit.chair`, remodelled for the pub at
2.31.142) and the cars outside (carpark.js `car`, 2.31.150), both 5. Walls, floors, ceilings, trims and outside count
too. Food on the shelves and in the crates (dormant produce, bakery, magazines, Lidl bags: foods.js) belongs to the
food remodel, not this list. Signs and printed labels (kit.js `label`) are flat prints: skipped, as in the pub.

Status: `todo` · `done (2.31.x)` = remodelled.

Builders: `js/levels/supermarket.js` (the shop), `js/levels/shopfit.js` (the shop's detailed fixtures, from the
remodel on), `js/levels/stock.js` (the products), `js/levels/lidlExterior.js` (outside), kit.js / carpark.js (shared).

Sheets: `scratchpad/remodel/shop/` (`before/`, `after-N/`, `beforeafter-N.png`, `consistency-N.png` per release).

## Shelving and fridges
- [x] Tall double-sided gondola runs — supermarket.js `shelf` — 2 → 5 — done (2.31.158): base deck with brushed kick plates, a panel per bay and row, slotted uprights, decks per bay on cantilever brackets, ticket channels, end panels, a header with blue fascias and a rounded capping
- [x] Wall shelving (alcohol) — supermarket.js `wallShelf` — 2 → 5 — done (2.31.158): the same, one-sided, stood off the wall (it ran into it)
- [x] Shelf-edge price strips — `shelf` / `chiller` / `freezerBank` texBox — 3 → 5 — done (2.31.158): held in their ticket channels (lips top and bottom)
- [x] Open multideck chillers on the back wall (MILK, CHEESE…) — supermarket.js `chiller` — 2 → 5 — done (2.31.158): stepped end panels with steel edge trims, perforated liner, well with louvred kick grille, steel bumper and acrylic riser, canopy with diffuser, air-curtain honeycomb and night blind, shelves with brackets, channels, acrylic fences and LED strips, header board on posts; no longer runs into the MONSTER fridge
- [x] Glass-door fridge and freezer banks (freezers, meat island, dairy) — supermarket.js `freezerBank` — 3 → 5 — done (2.31.158): framed doors (stiles, rails, glazing bead, gaskets), chrome handles on stand-offs, hinges, LED bars in the mullions, wire shelves with channels, louvred plinth, header with a light line
- [x] MONSTER fridge — supermarket.js MONSTER block — 3 → 5 — done (2.31.158): the same doors in black, the green-lit liner, the lit header box
- [x] Middle-aisle wire basket bins — supermarket.js `baskets` — 3 → 5 — done (2.31.158): round wire throughout (mesh floor, uprights, rails, divider), a heavy rim with rounded corners, a steel frame on legs over the black plinth
- [x] Middle-aisle price cards on sticks — `baskets` — 2 → 5 — done (2.31.158): backing board, clip, round stick, clamp on the rim
- [x] Aisle-end stacks on pallets, price boards on poles — supermarket.js `endStack` — 2 → 5 — done (2.31.158): display pallet (bottom boards, blocks, stringers, deck boards with grain), cardboard layer pad, framed board on a clamped pole
- [x] Veg crate island (black crates on stands) — supermarket.js `crates` — 2 → 5 — done (2.31.158): steel display table (rolled-edge tray, skirts, legs on feet, kick), plastic crates with rims, ribs, corner posts and handle holes; long veg kept inside them
- [x] Fruit & veg wall: angled tiers, crates, mirror — supermarket.js veg-wall block — 2 → 5 — done (2.31.158): steel stand, uprights, shelves on brackets, real crates, the mirror in a frame
- [x] Products on the shelves (cereal, crisps, tins, bottles, cans, jars, wine, milk, meat, choc, toiletries, rolls, special buys, frozen) — packaging.js + stock.js — 4 → 5 — done in the shared pass (2.31.205), rebuilt in the AAA pass (2.31.264 on, see below): 138 designed packs (Lidl's own brands and the big UK names) drawn into one picture, shelf-ready trays, e-paper shelf tickets that match the packs, every product instanced in 4m squares with three levels of detail
- [x] Hanging aisle signs on wires — supermarket.js `hang` — 2 → 5 — done (2.31.158): ceiling cups, wires, grippers, the board in an aluminium frame
- [x] MIDDLE OF LIDL banner — supermarket.js — 2 → 5 — done (2.31.158): the same hanging fittings

## The bakery
- [x] Bakery bins (wooden, three trays, perspex lips) — supermarket.js bakery loop — 2 → 5 — done (2.31.160): kick plinth, a base cupboard with a raised panel and pull, oak sides with rounded fronts, oak top with a blue fascia, trays on runners with rims and perspex lips; moved clear of the corner pillars
- [x] Baguette baskets — bakery loop — 1 → 5 — done (2.31.160): wicker baskets: woven bands in and out, stakes, rolled rims, a floor
- [x] Glass screen, header wall, chrome posts, corner pillars — bakery loop — 2 → 5 — done (2.31.160): floor shoe and head channel, glazing posts with beads, the BAKERY fascia between aluminium trims; all stopping at the corner pillars (they ran into them)
- [x] Deck ovens — supermarket.js `deckOven` — 2 → 5 — done (2.31.160): stand on legs with an undershelf, door frames round each deck, handles on stand-offs, deck read-outs, the control panel with dials, a steam hood and flue; off the wall
- [x] Rack oven and proving cabinet — bake-off block — 1 → 5 — done (2.31.160): the rack oven's door (window frame, hinges, long handle), control column with screen and buttons, hood and kick; the proving cabinet on castors with a glazed door (stiles, rails, gasket, handle, hinges), trays of dough behind misted glass, its control strip
- [x] Rack trolleys of trays — supermarket.js `rack` — 2 → 5 — done (2.31.160): square-tube frame on castors, runners each side, baking trays with rims, a push bar
- [x] Stainless bench, dough balls, rolling pin — bake-off block — 2 → 5 — done (2.31.160): a top with a rolled edge and upstand, round legs on bullet feet, rails and an undershelf; soft dough balls on flour, a turned rolling pin lying down (it stood up through the bench), a scraper
- [x] Flour sacks — bake-off block — 1 → 5 — done (2.31.160): soft paper sacks with folded, stitched tops, corner ears and a blue band

## The front: checkouts, tills, magazines
- [x] Self-checkout kiosks — supermarket.js `kiosk` — 3 → 5 — done (2.31.159): plinth, body with a blue band and service door, steel top, flatbed scanner and tower, screen on a stand with its VESA plate and housing, payment terminal with a keypad, receipt printer, basket shelf with a ribbed mat, bagging plate, bag hooks, status light
- [x] Chrome queue rails — supermarket.js `RAIL` — 3 → 5 — done (2.31.159): turned posts on domed flanges with collars and ball tops, round rails with end caps; the UNEXPECTED ITEM sign in a framed housing clamped to a post (it ran through one); stood off the wall
- [x] Till counters (conveyor, divider, bagging well, screen) — supermarket.js tills loop — 2 → 5 — done (2.31.159): counter with steel nosings and kick, belt with ribs, rollers and side guards, divider tray, scanner, packing well with lips and a divider, till screen on a pole, drawer, printer, card terminal
- [x] Cashier's seat — tills loop — 1 → 5 — done (2.31.159): a swivel chair: five-star base on castors, gas lift, padded seat and back
- [x] Till number poles — tills loop — 2 → 5 — done (2.31.159): flange, round pole, collar, a lightbox in an aluminium frame; Oliver's board clamped to till 3's pole
- [x] Queue-side sweet shelves — tills loop — 3 → 5 — done (2.31.159): a little one-sided gondola (the same uprights, brackets, ticket channels with prices, back panel, header)
- [x] Magazine shelves — supermarket.js `magShelf` + the end unit — 2 → 5 — done (2.31.159): plinth with kick plates, spine panels, slotted uprights, decks on brackets, wire fences, ticket channels with prices, end panels, rounded capping
- [x] Glass screen by the exit lane — supermarket.js — 3 → 5 — done (2.31.159): floor shoe, posts on flanges with ball tops, patch clamps, capping channel and a round handrail
- [x] Customer-service / bagging-area boards — supermarket.js — 2 → 5 — done (2.31.159): the customer-service board hung on wires in an aluminium frame (its rods stopped short of it); the bagging-area sign in its housing on the rail

## The foyer
- [x] Entrance / exit frames, door glass, exit-lane barrier — supermarket.js front-wall block — 2 → 5 — done (2.31.159): box-section jambs with seals, transom, the door operator's housing with end caps and a motion sensor, threshold, framed glass side screens; the exit: a rail and a one-way gate standing open
- [x] Foyer doors out to the car park — kit.js `window` — 3 → 5 — done (2.31.165): the painted car-park picture is gone: the foyer wall is open (lined, a ramp up to the paving) onto the real sliding doors outside, with see-through glass both ways
- [x] Flower buckets and flowers, the stand — supermarket.js foyer — 2 → 5 — done (2.31.159): a stepped steel stand with slatted wooden tops and nosings; tapered pails with rolled rims and water, kraft sleeves, stems with leaves, daisies, tulips and roses (the buckets stood inside the old stand)
- [x] Shopping trolleys nested in the foyer — supermarket.js — 1 → 5 — done (2.31.159): real trolleys nested in two rows: chassis on castors, tapered wire baskets, child-seat flaps, handles with grips
- [x] Stacked shopping baskets — supermarket.js — 1 → 5 — done (2.31.159): twelve nested baskets with slotted sides, rims and folding handles

## Staff only: the doorway and the stock room
- [x] STAFF ONLY doorway: strip curtain, steel jambs, buffers, sign box, keypad, hazard tape — supermarket.js — 3 → 5 — done (2.31.161): steel channel jambs with liners against the wall ends, yellow buffer rails on brackets, the head (below the wall, which it ran into), the strip rail with a clip per strip, the lit sign box in an aluminium frame, a keypad with keys and a screen
- [x] Cage trolley of stock — supermarket.js staff-door block — 2 → 5 — done (2.31.158): a roll cage: deck on four castors (plates, forks, tyres, hubs), round posts, mesh back and sides, top rail, a bar across the front; moved clear of the dairy fridges
- [x] Tall bin by the door — staff-door block — 2 → 5 — done (2.31.158): turned body with beads, base ring, domed lid with its swing flap; moved clear of the veg wall
- [x] Pallets of stock — supermarket.js `pallet` — 2 → 5 — done (2.31.161): real pallets (boards, blocks, stringers) under boxes stacked 2 x 2 a layer, or shrink-wrapped packs on cardboard trays
- [x] Pallet racking — stock-room block — 2 → 5 — done (2.31.161): upright frames (slotted posts on base plates, horizontal and diagonal bracing), box beams with connectors, wire mesh decks, column guards; boxes sit on the beams (they floated) and clear of the uprights
- [x] Roll cages — stock-room block — 2 → 5 — done (2.31.161): the roll cages from the shop floor (castors, mesh, rails)
- [x] Pallet truck — stock-room block — 1 → 5 — done (2.31.161): forks with tapered tips, load and entry rollers, the chassis and hydraulic pump, steering wheels, the tiller with its loop handle and release lever; moved out from under the racking
- [x] Staff table and mug — stock-room block — 1 → 5 — done (2.31.161): a laminate top with an edge band, apron, square legs on levelling feet; a mug of tea with a handle (it was the size of a flask) and Oliver's empty sandwich pack
- [x] Staff chairs — kit.js `Kit.chair` — 5 → 5 — done (2.31.142, the pub remodel)
- [x] Lockers — stock-room block — 1 → 5 — done (2.31.161): a plinth, bodies, doors with vent slots, handles and locks, hinges, a sloping top
- [x] Cardboard boxes (printed from the shop's atlas) — `carton` / `shopAtlas` — 3 → 5 — done (2.31.161): taped up along the top and down the ends

## Walls, floors, ceiling, lights, safety kit
- [x] Plain walls, front wall, corner pillars — supermarket.js `wallX` / `wallZ` — 1 → 5 — done (2.31.165): painted walls with the wall dressing (part 5) and now the ceiling's wall angle along their tops
- [x] Wall dressing: kick strip, bumper rail, corner guards — supermarket.js wall-dressing block — 2 → 5 — done (2.31.162): a kick moulding with a rounded top, the bumper rail as a rounded profile with a blue insert and end caps, steel angle guards screwed to the wall ends
- [x] Blue and yellow stripes along the walls — supermarket.js lights block — 2 → 5 — done (2.31.162): painted bands flush on the wall (they were boxes standing off it)
- [ ] Floors: shop tiles (with the sheen), stock-room concrete, quarry tiles, foyer, mat — kit.js `floor` — 3 → ? — todo
- [x] Ceiling tiles and LED panels — `shopAtlas` / `ceilingPanels` — 3 → 5 — done (2.31.165): a real suspended-ceiling grid (main runners and cross tees on the tile lines, stopping at walls and the bakery's slanted header); LED panels in aluminium frames with the diffuser set in
- [ ] Downlights (bake-off, stock room) — kit.js `Kit.lamp` 'down' — 4 → ? — todo
- [x] Front windows: mullions, head and sill — supermarket.js windows block — 2 → 5 — done (2.31.162): box-section mullions with pressure caps and black gaskets either side of the glass, the head with an inner trim, the sill with a sloped cill; the front wall no longer runs through the side wall
- [x] Posters in snap frames — wall-dressing block — 2 → 5 — done (2.31.162): a backing board and four rounded silver snap profiles
- [x] Fire points (extinguisher on a stand) — wall-dressing block — 2 → 5 — done (2.31.162): a stand with a tray and cradle, a turned extinguisher with its label band, black band, valve, lever, hose and horn, the sign board above (there was no fire point in the shop before; now one in the stock room)
- [x] CCTV domes — wall-dressing block — 2 → 5 — done (2.31.162): a base plate, a trim ring and a smoked half-dome

## Outside (lidlExterior.js)
- [x] The box: cladding, roof, parapet, plinth — `buildLidlExterior` — 3 → 5 — done (2.31.164): a rounded aluminium coping with drip lips, a chamfered plinth, folded corner flashings with screws, downpipes (hopper, brackets, a gully with a grate), extract cowls on the roof; the front cladding now stands in front of the shop's wall (it ran into it)
- [x] Glazing, corner doors — `buildLidlExterior` — 2 → 5 — done (2.31.164): box-section mullions with pressure caps, a sill rail and cill; sliding doors in aluminium frames under an operator box with a sensor, on a threshold plate; the small logo on a panel
- [x] Canopy and its columns — `buildLidlExterior` — 2 → 5 — done (2.31.164): a fascia with its grey band and coping, panel joints and recessed downlights underneath, turned steel columns on bolted base plates with cap plates
- [x] Logo pylons — `buildLidlExterior` — 2 → 5 — done (2.31.164): a rounded box in an aluminium frame, up on two steel posts with base plates and braces back to the roof (the stems went through the roof)
- [x] Bollards — `buildLidlExterior` — 2 → 5 — done (2.31.164): turned stainless with a domed top, a reflective band and a bolted flange
- [x] Trolley bay and its trolleys — `buildLidlExterior` — 2 → 5 — done (2.31.164): turned posts on flanges, rails round three sides, two rows of the shop's own detailed trolleys nested up, the sign on clamps
- [x] Car park: tarmac, lines, kerbs, paving — `buildLidlExterior` — 3 → 5 — done (2.31.164): 600 slab paving with joints, half-battered kerbs, bay lines that stop at the cross lines (they fought) and give way to the disabled bays, painted arrows, gully grates
- [x] Lamp posts — `buildLidlExterior` — 2 → 5 — done (2.31.164): a concrete collar, a tapered pole with a base shroud and access door, curved arms, lanterns with lenses
- [x] Cars — carpark.js `car` — 5 → 5 — done (2.31.150, the pub remodel)
- [x] Hedge, trees, fence — `buildLidlExterior` (outdoor.js) — 3 → 5 — done (2.31.164): turned trunks with flare and branches, staked and tied; a green weldmesh fence behind the hedge (the hedge is outdoor.js's leafy hedge; the grass and ground are left to the shared ground pass)

## Map audit
Shop entries in `tests/mapaudit_known.json`: 65 at the start (2.31.153). 43 after 2.31.158. 40 after 2.31.159. 25 after 2.31.160. 20 after 2.31.161. 13 after 2.31.162 (two bakery-corner junctions allowlisted). 0 after 2.31.164.

## The AAA pass (2.31.264 on: docs/maps/shop_overhaul.md)
The owner's brief (AAA_Map_Overhaul §5, §10–§18): richer products and fridges AND far cheaper to draw, real stock levels,
designed packaging and signs, the odd natural mess. What changed:
- **Bags** (`js/bagopen.js`, the owner's request): pick one up and it comes up in front of you, opens, the food comes
  out and the bag's gone (never in your hand, no THROW; everyone in a room sees it). The bag for life and the bakery's
  paper bags carry the real logo (`brands.js` `lidlLogo`, the same as the signs and posters).
- **Logo pylons** (`lidlExterior.js`): the two on the roof show the square logo filling each face, as real ones do
  (`supermarket.js` `logoSqTex`, one picture for all four faces); the band (`logoTex`) stays for the signs inside and
  the panel by the door.
- **Packaging** (`packaging.js`, new): Lidl's own logo (the owner allowed real brands on 2026-12-06), every pack a
  design of its own (138 of them, Lidl's own brands and the big UK names: name, brand, flavour band, size, price, multibuy or LIDL PLUS
  offers, the odd joke), painted once into one 2048-wide picture with the shelf tickets and the tray prints. Every bit of
  text is fitted and logged (FITLOG); tests/shopsigns fails on any cut-off or unreadable word.
- **Shelf tickets**: e-paper shelf labels (Lidl GB's are electronic) on the shelf edges, one per block of a product,
  showing its name, price, unit price and offer; produce crates and the veg wall carry their own.
- **Stock** (`stock.js`, rebuilt): blocks of 2-6 facings in shelf-ready trays (plain kraft mostly, the odd printed one),
  filled by how long since the run was filled and how fast each product sells (eye level sells faster): a third just
  filled, most half a day in, the odd run nearly sold out; taken from the front, the last tall one tipped back against
  the back, the odd pack left on the wrong shelf, empty trays where a product has sold through. Each food spot keeps its
  front facing bought, so the food sits on the shelf's lip instead of in the packs.
- **Drawing it**: every product is an instance of ~20 shared shapes (chamfered boxes, bags, bars, lathe-turned cans,
  bottles, jars, tubs and tubes), all from the one picture, grouped into 4m squares; each square has three levels of
  detail chosen by the camera's distance to its nearest product (full under 3m, simpler to 9m, flat beyond), so the
  whole shop's products are a few hundred draws at most and none of the detail you can see goes.
- **Fridges and freezers**: each runs its own stock (dairy, meat, cheese, MONSTER only (`energycan.js`'s three cans), frozen), finger marks by the
  door handles and the odd wipe on the glass (one see-through mesh for all the grime).
- **End stacks, middle aisle**: one product a stack, price boards that match the pack; middle-aisle bins piled up to
  just under the rim, the price card matching the bin, some sold down.
- **The afternoon's mess**: a basket left on the floor with someone's shopping in it, a trolley parked by the wine, a
  dropped crisp packet, till receipts on the floor.
- **The bakery**: what's left in each tray by the afternoon (the back row last, the odd tray sold out), crumbs where
  bakes have been taken, tongs on the bins (one pair left in a tray), paper bags in racks (printed), PLEASE USE THE
  TONGS on the glass.
- **Shop fittings**: tiny bevelled parts (crate ribs, tape, keys, wires) are plain boxes (shopfit.js `bev`): the
  rounding was under a pixel from anywhere you can stand.
- **Outside**: the exterior is cut into 12m squares (culled), the parked cars use carpark.js's far build (opt-in `far`).

