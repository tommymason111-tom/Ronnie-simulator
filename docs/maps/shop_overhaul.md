# AAA overhaul: Lidl (place `shop`)

The completion report for the owner's brief (`AAA_Map_Overhaul.md` §2–§3, §5, §10–§18) for the supermarket: the shop
floor, the bakery and bake-off room, the checkouts, the stock room behind STAFF ONLY, the foyer and the car park
outside. Item-by-item detail ratings stay in `docs/remodel/shop.md`; this is what the AAA pass did, how it was checked,
and what it cost or saved.

## Summary

The shop's worst problem was its cost: ~4.4M triangles and up to ~740 draws a view, most of them its products, and
Search & Destroy at Lidl (`tests/perfsnd`) over its frame-time limit in CI. The products were rebuilt to be both richer
and far cheaper: every pack is now a designed one (138 designs, Lidl's own brands and the big UK names, with flavours, sizes, prices and offers,
painted once into one picture) and every product on every shelf is an instance of a few shared shapes, in 4m squares
with three levels of detail. Stock levels, trays, tickets, the odd mess, the bakery's tongs, bags and crumbs and the
fridges' finger marks were added on top. The signs, posters and bags carry Lidl's real logo, and the bags you can
pick up now open in front of you (see New assets).

**Performance.** Search & Destroy at Lidl was measured the way `tests/perfsnd` does it (a phone, its processor
slowed 4×), on the old shop and the new in turn, three times each on the same machine. The new shop's median frame was
40, 63 and 70ms (the old one's: 62, 94 and 91). Its 90th percentile was 56, 118 and 122ms (the old one's: 163, 171 and
150). The limits are 75 and 150ms, and the old shop broke the 90th percentile one in two of its three runs. The draw's
own JavaScript halved. In free roam, a view now has a mean of 182 draws and 0.95M triangles (before: 295 draws and
2.17M), measured from the same 13 viewpoints.

**Memory.** The products' one picture (2048×3968, 43MB on the graphics card with its mipmaps, packed 91% full) replaced about 94 small pictures (~11MB), so the shop now uses more graphics memory: Search & Destroy at Lidl peaks at 315MB on the game's iPhone meter (`js/glmem.js`), up from 273MB (pictures 257MB, up from 206; geometry 59MB, down from 67). The pub, the heaviest place, peaks at 374MB. With the whole squad loaded (`tests/memsweep`, `MEM=squad`), Lidl's tab peaks at 739MB of its 1100MB limit. The picture can't be packed much tighter (a skyline packer fills it no better), and making it smaller would blur the packs' words, so it stays.

## Existing assets modified or replaced

- **Products on every shelf, fridge, freezer, pallet and bin** (`js/levels/stock.js`, rebuilt): were per-category
  shapes with a few generic pictures, drawn as hundreds of separate meshes. Now 138 designs (`js/levels/packaging.js`,
  new), each in its own category and shape family (cereal boxes, jars, tins, pasta and crisp bags, sweets, chocolate
  bars, biscuit tubes, loaves, cans, 2L bottles, wine, milk, yogurt pots and cheese, meat trays, frozen bags, toiletries,
  cleaning bottles, toilet and kitchen rolls, special buys) at real sizes.
- **Shelf-edge prices**: were a repeating price strip. Now an e-paper label per block of a product (name, price, unit
  price, multibuy or LIDL PLUS offer) in the ticket channel, matching the pack beside it; the price strip stays
  behind them as the channel's backing.
- **End-of-aisle stacks**: one product a pallet (crisps, cola, tortilla chips, chocolate, still water, red wine…), the
  board on its pole showing that product's name and its real offer.
- **Middle-aisle bins**: special buys tipped in, piled to just under the rim (they heaped 20cm over it), the card on
  its stick matching the bin (MIDDLE OF LIDL, name, price), some sold down.
- **Fruit and veg**: a printed ticket for every crate (name, price, per kg or each), the veg wall's too.
- **The MONSTER fridge**: MONSTER only (the owner's pick), in rows back to the liner: the game's own MONSTER cans
  (`js/energycan.js`, the cans agent's: the classic, JUICED MANGO LOCO and ULTRA WHITE), the same cans as in your hand,
  in the shop's levels of detail (its shelf can close to, its far-off can from 3m, a plain printed tube past 9m).
- **The shop's logo**: Lidl's own, in the game's colours (the blue square, the yellow disc in its red ring, LiDL across
  it with the i's dot red), on the shop's signs, the logo pylons outside and the posters. Real brands are the owner's
  call (2026-12-06; an earlier version of this pass had made-up ones). The two pylons on the roof now show the square
  logo filling each face, as real ones do (they had a small logo in the middle of a blue band); one picture for all
  four faces.
- **Shop fittings** (`js/levels/shopfit.js` `bev`): tiny bevelled parts (crate ribs, tape, keys, basket wires, ceiling
  runners) are plain boxes: their rounding was under a pixel from anywhere you can stand (~150k fewer triangles in view).
- **Outside** (`js/levels/lidlExterior.js`): one 382k-triangle mesh became 12m squares (what's out of view isn't drawn);
  the parked cars use carpark.js's new opt-in `far` build (no tread or wheel nuts, fewer segments: the nearest car is
  6.5m from anywhere you can stand).
- **Food spots**: each shelf food spot now has its front facing bought, so the food sits on the shelf's lip instead of
  in the packs; the middle-aisle bins' spots sit on top of their piles.

## New assets

- `js/levels/packaging.js`: the catalogue and the painter (packs, tickets, tray prints; `FITLOG` records every bit of
  text and whether it fit).
- Shelf-ready trays (six looks: plain kraft mostly, some printed), shown empty where a product has sold through.
- The afternoon's mess: a basket left on the floor in the sweets aisle with a crisp packet and a MONSTER in it, a
  trolley parked by the wine with a loo roll pack, a bottle and crisps in it, a dropped crisp packet, five till
  receipts on the floor by the tills and self-checkouts (printed: the shop's name, the lines, the total, a barcode).
- The bakery: tongs on the bins (one pair left in a tray by the last customer), paper bags in steel racks (the front
  bag printed FRESH BAKERY), the afternoon's stock in each tray (the back row last to go; the odd tray sold out), crumbs
  where bakes have been taken, a PLEASE USE THE TONGS sticker on the glass ("RONNIE, HANDS ARE NOT TONGS").
- Finger marks by every fridge door's handle and the odd cleaning swirl on the glass.
- **Lidl's bags open (2.31.273, the owner's request; `js/bagopen.js`).** Pick one up and it comes up into the middle of
  your view (in a headset: in front of it), the handles part, it tips towards you with the food showing in it, the food
  comes out ahead of you and the bag's gone (a puff of Lidl colours, then the card saying what was in it). It's never in
  your hand and THROW is never offered for it. In a room everyone sees it open, the host puts the food out, and it's
  gone for all. The bag for life and the bakery bags carry the real logo (`brands.js` `lidlLogo`, shared with the signs).

## Research

- UK Lidl stores: electronic shelf-edge labels, shelf-ready cardboard trays, the Middle of Lidl's wire bins and price
  cards on sticks, aisle-end pallet stacks with price boards, bakery bins with perspex flaps, tongs and paper bags
  (general knowledge of UK Lidl stores; the corporate site could not be reached from this machine, so no page was read).
- No outside images or assets were used: every pack, label and print is drawn by the game's own code.

## Signage and packaging

- Every pack and ticket's text is fitted to its space (only ever broken between words, never cut off) and logged;
  `tests/shopsigns.test.mjs` (new) fails on any cut-off word, any name or price drawn too small to read, and any shop
  sign (`supermarket.js` `signLog`) whose words don't fit with letters at least 3.5cm tall.
- Prices are consistent: the pack, its shelf ticket, its end-stack board and its bin card all show the same price and
  offer (`packaging.js` `priceLines`; a multibuy in whole pounds reads "2 FOR £2", as shops write it).
- Small packs are painted at a higher density (`FAM_DENS`: jars 1.7×, yogurt pots 1.6×, cans 1.5×, meat trays 1.4×,
  tins and toiletries 1.35×, chocolate bars and biscuit tubes 1.25× the 720 pixels a metre), so every pack's name is
  drawn 9px tall or more and none is cut off. The atlas grew from 2048×3520 to 2048×3968 for it (about 5MB on the
  chip). A long, low box (toothpaste) is laid out along its length; a box's side brand is only drawn where it fits; the
  yogurt pots' flavour goes on two lines under a smaller fruit; the meat labels are wider; the jars' labels taller.
- Real brands (the owner's call, 2026-12-06): most packs are Lidl's own brands, as on a real Lidl's shelves:
  Crownfield cereals, Bramwells jams and honey, Choco Nussa, Freshona tins, Combino pasta, Golden Sun rice, Snaktastic
  crisps, Fin Carré and J.D. Gross chocolate, Tower Gate biscuits, Rowan Hill bread, Freeway drinks, Saskia water,
  Milbona milk and yogurts, Valley Spire cheddar, Birchwood, Deluxe and Dulano meat, Harvest Basket, Chef Select, Ocean
  Sea, Trattoria Alfredo and Gelatelli frozen food, Cien and Dentalux toiletries, W5 and Formil cleaning, Floralys rolls,
  and Silvercrest, Parkside, Crivit and Playtive in the middle aisle. Next to them are the big UK names Lidl sells:
  Heinz, Ambrosia, Haribo, Bassett's, Trebor, Cadbury, McVitie's, Old Jamaica, Red Bull, Robinsons, Lynx, and MONSTER (its
  cans are `energycan.js`'s). The wines are Lidl's labels (Cimarosa, Ca' di Ponti, Allini) and Ronnie's own two jokes. Every name is drawn
  in the game's style, not copied artwork, and its price is a believable UK one.

## Materials and controlled imperfection

- Stock levels follow buying: how long since a run was filled (a third just filled, most half a day in, the odd one
  nearly sold out) and how fast each product sells (eye level faster); taken from the front; the last tall one in a
  facing tipped back against the back; the odd pack left on the wrong shelf, turned; empty trays.
- Packs are shaded darker towards the back of a shelf and on the lower shelves (the shelf above's shadow).
- Grime only where it has a cause: finger marks at the handles, crumbs where bakes sat. The floors stay clean (eating
  leaves nothing about since 2.31.231, the owner's call).

## Lighting and architecture

- The lights, ceiling, walls and floors are unchanged in this pass (the remodel's 2.31.158–165 work stands).
- The products take the shop's lights in two ways: card and paper packs are matte (Lambert), while film, plastic, glass
  and metal packs have a sheen from the ceiling lights (Phong, with its strength set per surface). All of them receive
  the shop's shadows but cast none, as before: the shelves' own shadows already cover them. Each copy's tint darkens it
  towards the back of a shelf and on the lower shelves.

## Collision

- Products have no collision of their own (as before): each run's box is `room.foodKeepOut`, and the shelves' decks
  carry the food. New colliders: the basket on the floor (its floor) and the parked trolley (its basket floor), each
  with a blocker so nobody walks through them; the middle-aisle piles are under the rim (inside the bins' blockers).
- The mess is laid out after the aisles are widened (`widenAt`), so nothing in a walkway is pulled apart.

## Screenshots

Same viewpoints before and after (`scratchpad/lidl/shots.mjs`: 35 views on an upright phone, 390×844, straight off
the game's canvas; `bagshots.mjs` for the bag, the whole page with its HUD, at set moments). The pictures aren't
committed (they'd only make the repository bigger); the three side-by-sides handed over with this report are:
- **A shelf close up**: before, the old generic packs; after, the designed ones (Bassett's, Haribo, Fin Carré…) in
  their trays, with their tickets.
- **The logo on a roof pylon** (from the car park): before, the made-up logo on a band; after, Lidl's square logo
  filling the face.
- **Opening a bag**: before, a flat picture of a bag over the screen with its food cut off at both edges, and the bag
  still in your hand with THROW lit; after, the bag up in front of you, its handles parted and what's in it showing.

## Performance

The A/B runs (S&D at Lidl, `tests/perfsnd`'s frames, the processor slowed 4×, old and new shop alternating on the
same machine, which other agents' tests were also loading):

| Run | Median frame | 90th percentile | Draw's JavaScript (median / 90th) | Triangles drawn | Draws |
|---|---:|---:|---:|---:|---:|
| old 1 | 62ms | 163ms | 39 / 81ms | 3.89M | 663 |
| new 1 | 40ms | 56ms | 20 / 26ms | 1.78M | 372 |
| old 2 | 94ms | 171ms | 46 / 100ms | 4.12M | 734 |
| new 2 | 63ms | 118ms | 30 / 59ms | 1.84M | 433 |
| old 3 | 91ms | 150ms | 50 / 104ms | 3.90M | 669 |
| new 3 | 70ms | 122ms | 33 / 58ms | 1.84M | 428 |

The simulation's share of a frame (20–37ms) is the same in both, so the difference is all in the drawing. The runs
got slower as the machine got busier, for both shops alike.

Draws and triangles from fixed viewpoints in free roam (a probe script run for this report, not committed; the same
cameras before and after, on an upright phone's screen):

| Viewpoint (free roam, a phone) | Draws before | Draws after | Triangles before | Triangles after |
|---|---:|---:|---:|---:|
| start | 477 | 333 | 2.60M | 1.37M |
| foyer-in | 423 | 309 | 2.44M | 1.29M |
| cross-aisle-w | 398 | 212 | 2.62M | 0.98M |
| aisle-toil | 383 | 193 | 2.68M | 0.97M |
| aisle-choc | 344 | 194 | 2.42M | 1.15M |
| middle | 154 | 104 | 1.67M | 0.67M |
| freezers | 148 | 117 | 1.82M | 0.75M |
| back-milk | 158 | 103 | 1.33M | 0.54M |
| tills | 532 | 305 | 3.11M | 1.41M |
| selfcheck | 552 | 244 | 3.14M | 1.17M |
| bakery | 67 | 75 | 1.34M | 0.64M |
| stockroom | 115 | 82 | 1.55M | 0.57M |
| veg | 87 | 93 | 1.47M | 0.83M |
| **mean of the 13** | **295** | **182** | **2.17M** | **0.95M** |

The release's own runs of the perf tests, on the final code (other agents' tests loading the machine the whole time):
- `tests/perf`: Lidl's start spot draws 474 times (its budget is 790), its signs on 20 sheets with none left single,
  310 glowing foods in one draw, no physics pair where nothing can move and no shader built during play.
- `tests/perfsnd`: a median frame of 66ms and a 90th percentile of 111ms (limits 75 and 150). The first run, with the
  machine at its busiest (a load of 17, five other test runs going), was 85 and 142ms; a rerun passed.

## Tests

New:
- `tests/bagopen.test.mjs`: a Lidl bag picked up on an upright phone, in the IWER headset and on a computer comes up
  into the middle of the view (in front of the headset, facing you), its handles part, what's in it shows and comes
  out, then the bag's gone and the hand's empty; THROW is never offered, and pressing it does nothing to the bag; the
  card saying what was in it fits the screen.
- `tests/shopsigns.test.mjs`: every word on every pack and ticket (138 designs, 833 bits of text) fits its space at a
  size you can read, and every sign in the shop fits.
- `tests/sweepmp.test.mjs` (added to): in a room, the other player sees the bag opened and it's gone for them too.

Changed, in the map audit (shared; each change can only take away false findings, never add one to a map):
`tests/lib/mapaudit_page.js` tags each piece with its LOD and level, and `dupe` (`mapaudit_probe.mjs`) no longer counts
one level of a LOD against another; `lod` (`mapaudit.test.mjs`) places its eye from a LOD's own box when it has one
(stock.js's squares switch by their nearest product, not their middle); `texel` (`mapaudit_probe_page.js`) measures an
instanced copy through its `aCell` patch, not the whole picture; and `lodPop` draws its picture without the LOD with
the LOD's updating off (left on, the LOD put its level back in while it was drawn, so nearly any change read as most of
it changing). The dump's triangles also come over a slice at a time (`MapAudit.dump({ parts: true })`, `trisPart`,
`trisOf`; the same pieces and triangles, checked on the bedroom): sent as one 400MB string, the shop's 8.5M triangles got
the audit's page killed for memory three times while other agents' tests filled the machine.

The release's runs, on the final code (2.31.273, rebased on the live branch's 2.31.272), one at a time with one browser:
- `signfit` (`PLACES=shop`): 1485 lines of text, 0 clipped, 0 squeezed, 0 misfit, 0 overlapping (it had found two
  bakery tags and a magazine squeezed and the sharing bag's name over its weight: fixed, below).
- `lint`, `shopsigns`, `bagopen`, `sweepmp`, `cans`, `squadload`, `memsweep` (quick, 295s), `vr` (`VR=1`), `vroff`: pass.
- `perf`: pass; the shop 479 draws from the start spot (budget 790; 739 before).
- `perfsnd`: pass (median 55ms, 90th percentile 87; limits 75 and 150) with the machine's load about 5. Before the
  rebase it failed twice with the load at 13-20 (median 93ms, 90th percentile 241 and 290), and so did the live branch
  (70 / 169); profiled the same way, 60 frames took 29.9s here and 44.0s on the live branch, with 434 draws and 1.9M
  triangles in view against 720 and 4.1M (S&D starts you on either side). Before the rebase, with the machine quieter:
  medians 40, 63 and 70ms (62, 94 and 91 before the overhaul).
- `gpumem`: pass (the pub's S&D peak, textures 262MB of 270: the shop isn't the peak).
- `mapaudit` (`PLACE=shop`, without the headset's pictures, `VRVIEWS=0`), on the code before the rebase (the shop's
  shapes haven't changed since: the rebase brought nothing of the shop's, and the fixes after it are words in
  pictures): 0 failing, 0 known, 22 allowed (the allowances that were there already: none added), 743s. The headset's
  pictures (`CHECK=vr`, a second page of the shop at once) were killed for memory twice while other agents' tests
  filled the machine: not verified this release.
- `vrroom` (only with `VR=1`: VR is paused, so it skips by default): fails here (a hand leaping while punching, twice)
  and on the live branch (a phone never starts): not from this pass, which doesn't touch arms or a room's start.
- `places`: pass (848s)

## Defects corrected

- Food spots at the shelf fronts put food into the packs (the packs now stand back there).
- The middle-aisle bins heaped up to 20cm over their rims with the food spot inside the heap.
- Objects laid out in a walkway were pulled apart by the aisle widening (the basket and trolley; now placed after it).
- The grime decals and food spots move with the widened aisles.
- A shelf run whose fixed design didn't fit could loop forever (it now stops); a tray style of 0 was skipped.
- A bag's reveal card ran off both sides of an upright phone's screen (its food cut off at the edges); it now wraps
  onto two rows, and `tests/bagopen` checks it fits.
- Found by the map audit (`PLACE=shop`) and fixed: the far-off round shapes were open underneath (a shelf under one
  counted as inside it); a block one deep that was deeper than its shelf went 2cm into the gondola's back (it now
  stands over the front edge); the cardboard trays' plain sides were the plain part of their picture stretched up to
  35 to 1 (now one colour, the same colour); a sold-out bin left its food spot in mid-air (a bin's last pack is never
  taken); food spots were added in the back 30cm of the fridges, out of reach in a headset (`reachOut`, moved with the
  widened aisles); the glass in a door frame and the pallet racks' end plates shared faces with their frames
  (z-fighting); the dropped receipts' paper lay under the floor's pull-forward (now the decal alone); the bakery's
  sticker vanished from behind; the end stacks' food spots floated over sold-out packs (now on a product's top). Its texture check then found the packs'
  pictures stretched where few look: a box's or bag's back was its side strip spread three times too wide (it now shows
  the front again, the right way round from behind), a deep pack's top a sliver of the side smeared over it (now the
  side's plain colour), a tin's or jar's lid a sliver of rows squeezed in (now one row of its picture), a meat tray's
  walls the tray colour stretched 14 to 1 (now one colour), and a cardboard tray's lip, 10 to 40 times as long as it's
  high, its print spread along it (now one column of the print: it's bands across, `paintTray`; the far box's patch
  narrowed to that column, `lipCell`, so it stays one of the far boxes' draws). No stock shape is now stretched over 3 to 1 at any distance.
- Found by `tests/signfit` (2.31.272) and fixed: two bakery tags' names were squeezed thin to fit (CINNAMON SWIRL 55p
  to 71%, SAUSAGE ROLL 49p to 83%): a tag's picture is now its own shape (the bins' narrower tags no longer stretch it),
  with the price in a blue box and the name beside it as big as fits; the sharing bag's two-line name ran into its
  weight under it (a crisps bag's name now sits higher); and CAKE WEEKLY was squeezed to 82% on its cover (`foods.js`
  `magazineCoverTex`: a long title is printed smaller instead). The six cut-off labels it found on the live branch
  (CHOC SPREAD, SHOWER GEL and CONDITIONER, each twice, on the old stock's pack pictures) went with those pictures:
  0 clipped here (the live branch, run the same way: 6 clipped, 3 squeezed).

## Verified and unverified

Looked at by eye (screenshots, an upright phone's 390×844 unless noted):
- The aisles, shelves at eye level, low and close up, the cereal, the end stacks, the middle aisle's bins, the dairy
  fridge, the milk, the MONSTER fridge, the freezers, the bakery and its trays (crumbs, tongs, bags, the sticker), the
  fridge glass zoomed in (finger marks), the basket on the floor, the trolley by the wine, the receipts (from above
  and from standing height), the tills and self-checkouts, the foyer, outside, the car park and the whole shop from
  above.
- A bag being opened, frame by frame on an upright phone (with the HUD), and the logo pylons from the car park.
- In a headset (the IWER Quest emulator): an aisle, a shelf, a fridge, the bakery and the tills; a bag opening in front
  of the headset (`tests/bagopen` measures where it is and that it faces you).
- On a PC screen (1280×720): the entrance, an aisle, the MONSTER fridge and the bakery.

Not looked at by eye:
- Every one of the 138 pack designs close up: a sample was, and `tests/shopsigns` checks every word on every pack and
  ticket instead.
- The levels of detail changing while walking, on a real headset: the map audit's pop test and still shots checked
  them, not a real Quest.
- Real devices: everything ran in headless Chromium on a software renderer.

## Remaining limitations

- The MONSTER cans are `energycan.js`'s (the cans agent's, 2.31.254 on), so close to they're its shelf can (about 800
  triangles each, against about 300 for the shop's own cans); from 3m they're its far-off can (about 150) and past 9m a
  plain printed tube, as the other products are.
- The own-brand names come from general knowledge of Lidl GB's ranges: which brand is on which product wasn't checked
  against Lidl's site (it couldn't be reached from the test machine).
- **The foods' own models** (`js/foods.js`, shared with every map) are now the largest single triangle cost in some of
  the shop's views. They are out of this pass's scope.
- The lights and architecture were not reworked (see above). The checkouts, CCTV, fire points, doors and canopy are the
  remodel's (2.31.159–164, `docs/remodel/shop.md`).
- Worn shelf edges and floor scuffs weren't added in this pass, and the floors are still a todo in the remodel's list.
- Research came from general knowledge of UK stores. The corporate site couldn't be reached from the test machine.

## Tools

Playwright (headless Chromium, SwiftShader) for every screenshot and measurement; Python/PIL for contact sheets. No
Blender, no downloaded assets.
