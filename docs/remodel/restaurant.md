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

Status: `todo` · `done (2.31.x)` = remodelled · `shared pass` = left to the shared pass.

Builders: `js/levels/restaurant.js` (the place: what things do: colliders, blockers, seats, spawns, signs, lights),
`js/levels/restfit.js` (the restaurant's detailed fittings, from the remodel on), kit.js (shared).

Sheets: `scratchpad/remodel/restaurant/` (`before/`, `after-N/`, `beforeafter-N.png`, `consistency-N.png`).

## The dining room
- [ ] Round diners' tables and the date table (cloths to the floor) — kit.js `Kit.table` round — 2 → ? — todo
- [x] Dining chairs — kit.js `Kit.chair` — 5 → 5 — done (2.31.142, the pub remodel)
- [ ] Table candles (one on every table, the booths too) — restaurant.js candle loops — 2 → ? — todo
- [ ] The date table's rose in a bud vase — restaurant.js date block — 2 → ? — todo
- [ ] Low planter screens — restaurant.js `planter` — 1 → ? — todo
- [ ] Dessert trolley — restaurant.js trolley block — 1 → ? — todo
- [ ] Grand piano — restaurant.js piano block — 1 → ? — todo
- [x] Pianist's stool — kit.js `Kit.stool` — 5 → 5 — done (2.31.142)
- [ ] Lobster tank and its cabinet — restaurant.js tank block — 2 → ? — todo
- [ ] Chandeliers — restaurant.js `chandelier` — 2 → ? — todo

## Booths along the back
- [ ] Velvet banquette (back and seat) — restaurant.js booths block — 1 → ? — todo
- [ ] Booth dividers — restaurant.js booths block — 1 → ? — todo
- [ ] Booth tables (cloths) — kit.js `Kit.table` — 2 → ? — todo
- [x] Booth chairs — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [ ] Wall lights over the booths — restaurant.js `k.lamp` row — 2 → ? — todo
- [ ] Windows on the street (frames, curtains) — kit.js `window` — 3 → ? — todo

## The pass and the kitchen
- [ ] The pass counter and its bulkhead — restaurant.js pass block — 1 → ? — todo
- [ ] Heat lamps over the pass — restaurant.js pass block — 2 → ? — todo
- [ ] Plates waiting on the pass — restaurant.js pass block — 1 → ? — todo
- [ ] Kitchen range run (counter, burners, pots, splashback) — restaurant.js kitchen block — 1 → ? — todo
- [ ] Kitchen prep island — restaurant.js kitchen block — 1 → ? — todo
- [ ] Kitchen swing doors (propped open) — restaurant.js kitchen block — 1 → ? — todo

## The private dining room
- [ ] Glass screen: low wall, glazing, gilt mullions, door post, header — restaurant.js private block — 2 → ? — todo
- [ ] The long table (cloth) — kit.js `Kit.table` — 2 → ? — todo
- [x] Its chairs — kit.js `Kit.chair` — 5 → 5 — done (2.31.142)
- [ ] Pendant over the table — restaurant.js private block — 2 → ? — todo
- [ ] Sideboard — restaurant.js private block — 1 → ? — todo
- [ ] Ronnie's birthday cake (three tiers) — restaurant.js private block — 1 → ? — todo (a prop built here, not a food)

## The wine bar and the lounge
- [ ] Bar counter (front, top, brass rail) — restaurant.js bar block — 2 → ? — todo
- [x] Bar stools — kit.js `Kit.stool` — 5 → 5 — done (2.31.142)
- [ ] Wine wall (a printed picture of a rack) — restaurant.js `wineTex` label — 2 → ? — todo
- [ ] Pendants over the bar — restaurant.js bar block — 2 → ? — todo
- [ ] Velvet armchairs — restaurant.js `armchair` — 1 → ? — todo
- [ ] Low pedestal tables — restaurant.js lounge block — 2 → ? — todo

## The foyer
- [ ] Foyer walls and the archway (gold trim) — restaurant.js foyer block — 2 → ? — todo
- [ ] Maître d' podium and the book — restaurant.js foyer block — 1 → ? — todo
- [ ] Velvet rope stanchions and ropes — restaurant.js foyer block — 2 → ? — todo
- [ ] Waiting bench — restaurant.js foyer block — 1 → ? — todo
- [ ] Cloakroom cupboard and the coats — restaurant.js foyer block — 1 → ? — todo

## Walls, ceiling, floors
- [ ] Walls (oxblood) — restaurant.js `wallX` / `wallZ` — 1 → ? — todo (dressed by the wall dressing)
- [ ] Wall dressing: skirting, panelled wainscot, dado rail, damask, cornice — restaurant.js wall-dressing block — 2 → ? — todo
- [ ] Brass wall sconces — restaurant.js wall-dressing block — 3 → ? — todo
- [ ] Gilt picture frames (the pictures are prints) — restaurant.js `painting` — 1 → ? — todo
- [ ] Sign boards (the jokes are prints) — kit.js `label` — skip (flat printed signs)
- [ ] Coffered ceiling and its beams — restaurant.js `restCeiling` + beams — 2 → ? — todo
- [ ] Floors: boards, dining carpet, foyer carpet — kit.js `floor` — 3 → ? — shared pass
- [ ] Glowing bulbs (candles, sconces, chandeliers) — kit.js `Kit.lamp` — 4 → ? — shared pass

## Map audit
Restaurant entries in `tests/mapaudit_known.json`: 0 at the start (2.31.153).
