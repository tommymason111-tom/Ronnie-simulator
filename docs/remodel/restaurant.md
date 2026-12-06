# Remodel: La Grande Portion (place `restaurant`)

Every item the restaurant builds, one line each, with its builder (file: function / block), its detail rating before
and now, and its status. This file is how the remodel survives a restart: update it as each item lands, commit with it.

**Detail rating (1–5)** (the same scale as `docs/remodel/pub.md` and `docs/remodel/shop.md`):
1. raw boxes / cylinders, one flat colour each;
2. a few sub-parts, flat colours;
3. proper sub-parts and some shaping (turned, rounded), but flat colours or raw edges;
4. real proportions, rounded / bevelled edges, all the sub-parts, a real material (grain, weave, pebble, brushing,
   shine, relief);
5. 4 plus the fine detail: joints, welts, buttons, mouldings, hardware, wear.

**Target: 5 for every item** (the owner, 2026-12-04: no item plainer than the most detailed thing on the map). The
restaurant's most detailed things before the remodel: the dining chairs (kit.js `Kit.chair`) and the bar stools
(kit.js `Kit.stool`), both 5 since the pub remodel (2.31.142). Everything else was boxes and cylinders (1–2). Food
on the tables and the pass (foods.js) belongs to the food remodel. Signs, the wine list, the lobsters' names and
the paintings' pictures (kit.js `label`, canvas prints) are flat prints: skipped, as in the pub and the shop (their
frames and boards are items). Shared builders left to the later shared pass that covers every map: kit.js `floor`
(the floors) and kit.js `Kit.lamp` (the glowing bulbs).

**Done at 2.31.188 (batch 3, the room's shell).** Every item is at 5 except the shared-pass rows (floors, `Kit.lamp`) and the flat prints.

Status: `todo` · `done (2.31.x)` = remodelled · `shared pass` = left to the shared pass.

Builders: `js/levels/restaurant.js` (the place: what things do: colliders, blockers, seats, spawns, signs, lights),
`js/levels/restfit.js` (the restaurant's detailed fittings, from the remodel on), kit.js (shared).

Sheets: `scratchpad/remodel/restaurant/` (`before/`, `after-N/`, `beforeafter-N.png`, `consistency-N.png`).

## The dining room
- [x] Round diners' tables and the date table (cloths to the floor) — kit.js `Kit.table` round — 2 → 5 — done (2.31.181): restfit `clothTable`: a cast-iron pedestal on four scrolled feet with brass pads under an oak top; the linen cloth draped over it in soft folds with a rolled edge and a hem (outer and inner faces); a laid place at every chair (gilt charger, rimmed plate with a gilt line, folded napkin, knife, fork, spoon, wine glass, tumbler; Ronnie's napkin is missing)
- [x] Dining chairs — kit.js `Kit.chair` — 5 → 5 — done (2.31.142, the pub remodel)
- [x] Table candles (one on every table, the booths too) — restaurant.js candle loops — 2 → 5 — done (2.31.181): restfit `candle`: a turned brass candlestick, a wax candle with drips and a wick, set between the places
- [x] The date table's rose in a bud vase — restaurant.js date block — 2 → 5 — done (2.31.181): restfit `roseVase`: a cut-glass bud vase, a stem with two leaves, a rose of cupped petals
- [x] Low planter screens — restaurant.js `planter` — 1 → 5 — done (2.31.181): restfit `planter`: an oak trough (recessed plinth, corner posts with brass caps, fielded panels all round, a moulded rim), soil, a clipped box hedge (outdoor.js leaves)
- [x] Dessert trolley — restaurant.js trolley block — 1 → 5 — done (2.31.181): restfit `dessertTrolley`: brass tube frame, marble shelves on brass trays, a spindled gallery round the top, ball finials, a curved push handle, two big spoked wheels and two castors, the sign on a framed board
- [x] Grand piano — restaurant.js piano block — 1 → 5 — done (2.31.181): restfit `grandPiano`: the real curved case (rim, bottom, spruce soundboard, gilt iron frame, strings, tuning pins), the lid propped open on its stick, key bed and cheek blocks, 52 white and 36 black keys, fallboard, music desk, three turned legs on brass castor cups, the lyre and its pedals; turned to face the room
- [x] Pianist's stool — kit.js `Kit.stool` — 5 → 5 — done (2.31.142)
- [x] Lobster tank and its cabinet — restaurant.js tank block — 2 → 5 — done (2.31.181): restfit `lobsterTank`: an oak cabinet with doors, a framed tank with real glass (one see-through sheet with the private room's, no draws added), gravel, rocks, weed, an air stone with bubbles and its airline, the lobsters printed on the back, a deep hood with brass trims carrying the sign
- [x] Chandeliers — restaurant.js `chandelier` — 2 → 5 — done (2.31.181): restfit `chandelier`: plaster ceiling rose, canopy, a chain, a turned brass stem, eight scrolled arms with drip pans and candle sleeves, crystal drops, a glass globe in a brass cage with a finial

## Booths along the back
- [x] Velvet banquette (back and seat) — restaurant.js booths block — 1 → 5 — done (2.31.181): restfit `banquette`: recessed plinth, oak seat front with a gilt bead, buttoned seat cushions between the dividers, channel-tufted backs, an oak shell with a moulded cap
- [x] Booth dividers — restaurant.js booths block — 1 → 5 — done (2.31.181): restfit `boothDivider`: an oak frame with posts and rails, fielded panels low and buttoned velvet panels high on both faces, a moulded cap, a brass finial and coat hooks
- [x] Booth tables (cloths) — kit.js `Kit.table` — 2 → 5 — done (2.31.181): restfit `clothTable`: turned oak legs on brass feet, aprons, the draped cloth, two places laid
- [x] Booth chairs — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [x] Wall lights over the booths — restaurant.js `k.lamp` row — 2 → 5 — done (2.31.188): restfit `sconce` (two arms) over each booth divider: a cast oval back plate with a beaded rim, a knop and a drop, scrolled arms with curls, drip pans, candle sleeves, pleated silk shades with brass rims, carriers and finials
- [x] Windows on the street (frames, curtains) — kit.js `window` — 3 → 5 — done (2.31.188): restfit `sashWindow`: a deep moulded casing with a gilt bead, an oak window board on turned brackets, two sashes (stiles, rails, meeting rails, glazing bars, horns) glazed in the see-through sheet, a brass fastener and sash lifts; gardenfit `curtain`: pleated velvet on a pole with rings, finials, brackets and tie-backs

## The pass and the kitchen
- [x] The pass counter and its bulkhead — restaurant.js pass block — 1 → 5 — done (2.31.183): restfit `pass`: a stainless counter (carcass, brushed panels, a recessed kick, a raised marine edge on the top), a chrome gantry on turned posts, a ticket rail with the orders clipped on
- [x] Heat lamps over the pass — restaurant.js pass block — 2 → 5 — done (2.31.183): restfit `pass`: black housings with polished reflectors hung under the gantry
- [x] Plates waiting on the pass — restaurant.js pass block — 1 → 5 — done (2.31.183): restfit `passPlate`: rimmed white china with a gilt line
- [x] Kitchen range run (counter, burners, pots, splashback) — restaurant.js kitchen block — 1 → 5 — done (2.31.183): restfit `kitchenRange`: stainless base units with bar-handled doors and windowed ovens, a thick top with an upstand, burners with cast pan supports and caps, control knobs, stock pots with lids and handles, the extraction canopy (sloped front, back plate, baffle filters)
- [x] Kitchen prep island — restaurant.js kitchen block — 1 → 5 — done (2.31.183): restfit `prepTable`: a stainless top, round legs on bullet feet, an undershelf, chopping boards and a knife block
- [x] Kitchen swing doors (propped open) — restaurant.js kitchen block — 1 → 5 — done (2.31.183): restfit `swingDoor`: a framed, panelled leaf with a porthole window in a chrome ring, a kick plate, a push plate and three hinges

## The private dining room
- [x] Glass screen: low wall, glazing, gilt mullions, door post, header — restaurant.js private block — 2 → 5 — done (2.31.183): restfit `glassScreen`: a panelled dado with a skirting on both faces, a moulded oak capping with gilt beads, gilt glazing bars and head rails, a fluted pilaster door post with base and cap, the doorway's trim
- [x] The long table (cloth) — kit.js `Kit.table` — 2 → 5 — done (2.31.181): restfit `clothTable`: the same, a place laid at all nine chairs
- [x] Its chairs — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [x] Pendant over the table — restaurant.js private block — 2 → 5 — done (2.31.183): restfit `pendant`: a ceiling rose, a brass rod with a ball joint, a pleated silk drum shade with brass rims on a spider
- [x] Sideboard — restaurant.js private block — 1 → 5 — done (2.31.183): gardenfit `cabinet`: drawers over doors with brass knobs, a plinth and a moulded top
- [x] Ronnie's birthday cake (three tiers) — restaurant.js private block — 1 → 5 — done (2.31.183): restfit `cake`: three iced tiers on a silver stand, piped borders and swags, sugar roses, candles with flames

## The wine bar and the lounge
- [x] Bar counter (front, top, brass rail) — restaurant.js bar block — 2 → 5 — done (2.31.183): restfit `barCounter`: fielded oak panels between pilasters, a recessed plinth, a thick mahogany top with an arm-rest roll and a gilt bead, a brass foot rail on brackets with rosettes (now facing the room)
- [x] Bar stools — kit.js `Kit.stool` — 5 → 5 — done (2.31.142)
- [x] Wine wall (a printed picture of a rack) — restaurant.js `wineTex` label — 2 → 5 — done (2.31.183): restfit `wineWall`: an oak rack of cubbies with a bottle lying in each (neck and foil out), side pilasters, a cornice and a plinth (the printed picture is gone)
- [x] Pendants over the bar — restaurant.js bar block — 2 → 5 — done (2.31.183): restfit `pendant`: the same pendant with amber drum shades
- [x] Velvet armchairs — restaurant.js `armchair` — 1 → 5 — done (2.31.183): restfit `clubChair`: a velvet club chair: turned bun feet, a piped base, a buttoned seat cushion, rolled arms with piped ends, a deep-buttoned back with a rolled top
- [x] Low pedestal tables — restaurant.js lounge block — 2 → 5 — done (2.31.183): restfit `pedestalTable`: a marble top with a brass edge band, a turned oak column, three scrolled feet

## The foyer
- [x] Foyer walls and the archway (gold trim) — restaurant.js foyer block — 2 → 5 — done (2.31.183): gardenfit `architrave`: moulded gilt architraves with plinth blocks and a bead on both faces of the archway (the wall dressing stops at them)
- [x] Maître d' podium and the book — restaurant.js foyer block — 1 → 5 — done (2.31.183): restfit `lectern`: a panelled oak lectern on a plinth, a sloped desk with a brass book stop, a pen ledge with a brass bell; the book lies open on the slope
- [x] Velvet rope stanchions and ropes — restaurant.js foyer block — 2 → 5 — done (2.31.183): restfit `stanchion` / `rope`: weighted domed bases, turned columns, ball tops with rings; sagging velvet ropes on brass snap hooks
- [x] Waiting bench — restaurant.js foyer block — 1 → 5 — done (2.31.183): restfit `waitingBench`: turned legs, an oak rail, a buttoned velvet seat, a buttoned back in an oak frame against the wall
- [x] Cloakroom cupboard and the coats — restaurant.js foyer block — 1 → 5 — done (2.31.183): restfit `cloakroom`: an open oak wardrobe (sides, back, plinth, cornice), a hat shelf with a bowler on it, a brass rail with coats on wooden hangers

## Walls, ceiling, floors
- [x] Walls (oxblood) — restaurant.js `wallX` / `wallZ` — 1 → 5 — done (2.31.188): covered by the wall dressing
- [x] Wall dressing: skirting, panelled wainscot, dado rail, damask, cornice — restaurant.js wall-dressing block — 2 → 5 — done (2.31.188): restfit `wallDress`: a moulded oak skirting, fielded wainscot (boarding, stiles, rails, raised fields in moulded frames), a gilt moulded dado rail, the damask paper (a print), a moulded picture rail, a coved cornice with a dentil course and a gilt bead; each band stops at whatever stands in it
- [x] Brass wall sconces — restaurant.js wall-dressing block — 3 → 5 — done (2.31.188): restfit `sconce` (one arm), as the booth lights
- [x] Gilt picture frames (the pictures are prints) — restaurant.js `painting` — 1 → 5 — done (2.31.188): restfit `giltFrame`: a swept moulding with mitred corners (bead, scotia, ogee, hollow, sight bead), pearls round the sight, corner shells, a cartouche crest, a brass title plate, cords to a hook on the picture rail; a brass picture light over the big one
- [ ] Sign boards (the jokes are prints) — kit.js `label` — skip (flat printed signs)
- [x] Coffered ceiling and its beams — restaurant.js `restCeiling` + beams — 2 → 5 — done (2.31.188): restfit `cofferPlan` / `cofferedCeiling`: 1.5m coffers wherever they clear the walls, moulded beams with gilt beads, bosses with gilt rosettes where they cross, a moulded frame with a gilt bead and a rosette in each coffer; the chandeliers and pendants hang from the beams' soffits where they meet one; the ceiling between is plain plaster
- [x] Floors: boards, dining carpet, foyer carpet — kit.js `floor` — 3 → 5 — done in the shared pass (2.31.205, docs/remodel/shared.md)
- [x] Glowing bulbs (candles, sconces, chandeliers) — kit.js `Kit.lamp` — 4 → 5 — done in the shared pass (2.31.205, docs/remodel/shared.md)

## The AAA pass (2026-12-06, the owner's `AAA_Map_Overhaul.md`)
The full report: `docs/maps/restaurant_overhaul.md`. Every item below is at 5.
- [x] Floors — restaurant.js floors — herringbone parquet (restfit2 `parquetTex`), the claret carpet (`claretTex`) with a brass edge standing 1cm proud, the foyer's marble (`marbleTex`), the kitchen's quarry tiles (`quarryTex`)
- [x] Kitchen — restaurant.js `kitchen` + restfit2 — rebuilt as one works: dry store (`wireShelf`), fridges (`uprightFridge`), cold prep (`steelUnit` with gastronorm pans), the hot line (`hotLine`: grill, two ranges, griddle, fryer, bain-marie, hot cupboard on their own feet; a salamander on wall brackets; a pan shelf on brackets; the canopy with its back, baffle filters standing in a grease gutter under a top rail), the wash-up (`washUp`: sinks, pre-rinse arm on a wall bracket, the hood dishwasher, racks, the plate rack), pastry/prep/chef's benches (bar handles on the drawers), `handBasin`, `firePoint`, `fireDoor` (a closer with an elbowed arm to a shoe on the frame), `wallClock`, tiles, a suspended ceiling, its safety signs
- [x] Bar — restaurant.js bar block + restfit2 `bar2`, `backBar`, `espresso`, `till`, `waiterStation`, `barMat` — a counter at bar height with its foot rail, the underbar, the back bar: oak cupboards, the glass washer, two runs of bottle fridges hollow behind real glass (black insides, a steel back, a shelf, the bottles, a light), the mirrored upper case, racked wine lying on its slats; the till's screen and card reader tipped back toward the staff
- [x] Signs — restsign.js — every sign the real object it is (see the report); screw heads closed; `tests/restsigns.test.mjs`
- [x] Tables — restaurant.js `MEALS`, `DINER_CHAIRS`, `DINER_SEATS`; restfit `place`, restfit2 `wineBottle`, `breadBasket`, `billFolder` — each table somewhere in its evening (laid, cleared places, finished: crumpled napkins, a smear of jus and crumbs on the plates, a drop of red on the cloth, the bill); food keeps out of the glasses and candles (`keepOut` → `room.foodKeepOut`)
- [x] Foyer — restfit2 `entranceDoors`, `looDoor`; restaurant.js — glazed entrance doors with the street behind, the toilets' door and plaque, the menu and a review by the door
- [x] Fixes found by the audit — club chairs' backs (leaned sideways), the picture light's hood (faced the room on the far wall), the sash lifts, tent cards: `put()`'s x turn is about the world's x after the turn, so a lean is now made in the shape's own frame (`.rotateX` on the geometry)
- [x] Light pools — restaurant.js lighting — pools no wider than what they lie on: the private table's one 3m pool (over a 1m-wide table) and the bar's 4m pool (over a 0.57m counter) hung in the air past them and lit anyone there up to the top's height (and drew a hard edge across a low camera); now a row along the private table, a pool on the bar top under each pendant, and their light on the floor (on the staff's mats behind the bar)
- [x] Real brands (allowed from 2026-12-06) — the lager tap's pump clip is Kronenbourg 1664 (it was a made-up lager), La Marzocco's name on the espresso machine; Ronnie's Reserve stays the house's own

## Map audit
Restaurant entries in `tests/mapaudit_known.json`: 0 at the start (2.31.153). 0 after 2.31.181. 0 after 2.31.183. 0 after 2.31.188.
