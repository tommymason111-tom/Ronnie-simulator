# La Grande Portion (place `restaurant`): the AAA pass

The owner's brief (2026-12-06, `AAA_Map_Overhaul.md`), applied to the restaurant: §2–§3 and §10–§18, with the pub's
standards (§4) where a restaurant fits them: tables, a working kitchen and bar, menus and signs, lighting. This is the
§17 report. Code: `js/levels/restaurant.js` (what things do), `js/levels/restfit.js`, `restfit2.js` (the fittings),
`restsign.js` (the signs). Item list: `docs/remodel/restaurant.md`.

## What it is now

A fancy, slightly over-the-top French-style restaurant: oxblood damask, gilt, candlelight, a coffered ceiling, a
herringbone floor, the claret carpet in the dining room, a marble foyer, a working kitchen behind the pass and a wine
bar. Its own identity next to the pub (honey pine, beer, telly) and Lidl (bright, functional).

## Existing assets changed or replaced

- **Floors:** the plain oak boards relaid as a 45° herringbone parquet (1:4 blocks), the dining room's claret carpet
  with brass edge strips where it meets the parquet, the foyer in black and white marble (a dark carpet before), the
  kitchen in quarry tiles (it had the dining room's boards before).
- **Ceilings:** the plaster and the alcoves as merged world-UV planes; the kitchen gets a tiled suspended ceiling with
  LED panels (it had the dining room's plaster before).
- **Kitchen (rebuilt as one works, restfit2.js):** dry store on wire shelving with stock, upright fridges, cold prep on
  stainless units with gastronorm pans, the hot line under its canopy (range, fryer, grill, pots), the wash-up by the
  doors (dishwasher, racks, the plate rack), pastry and prep benches, the chef's bench behind the pass, a separate
  hand-wash basin (soap, paper towels, a pedal bin), the fire point (extinguishers, blanket), the fire exit door with its
  push bar, a wall clock, white tiles to door height, and its signs (fire exit, hot surfaces, now wash your hands, the
  prep list).
- **Bar (restfit2.js `bar2`, `backBar`):** a counter at a real bar height with a foot rail and its stools, the staff's
  underbar (sink and drainer, glass racks, drip mats) and an aisle behind it, the back bar (glass-fronted fridges you
  see the bottles in, oak cupboards, the glass washer, the espresso machine with La Marzocco's name and its grinder, the
  spirits and racked wine), the till, rubber mats on the floor behind, the pump clips (Kronenbourg 1664, and Ronnie's
  Reserve, the house's own), the waiter's station in the alcove (cutlery, napkins, side plates, water jugs, bread).
- **Light:** every pool of light lies on what it lights and is no wider than it. The bar's one 4 m pool (over a 0.57 m
  counter) and the private table's 3 m one (over a 1 m table) hung in the air past them, lit the legs of anyone at the
  bar or the laps of anyone at the table up to the top's height, and drew a hard line across a low camera; now a pool
  on the bar top under each pendant, a row of them along the private table, and their light on the floor.
- **Wall dressing (restfit.js `wallDress`):** the walls are split into faces only by what reaches the cornice; the
  skirting, wainscot, dado rail, paper, picture rail and cornice now run round everything else (the cloakroom, a door,
  the booth dividers, the back bar), and the paper carries on above anything that stops short of the cornice. The
  damask's pattern is set out on the wall itself, so it runs on unbroken from piece to piece (it restarted at every
  piece before, and the cornice stopped short over the cloakroom and between the booths).
- **Signs (restsign.js, all of them):** every sign rebuilt as the real thing it is: a gilt-lettered board, a framed
  card on a cord from the picture rail, an engraved brass plaque on screws, a chalk slate, a lit panel hung on rods
  from the bulkhead, ISO 7010-style safety signs (exit, hot surface, wash hands, fire point), a fascia over the pass
  and the bar, pump clip badges, a tent card, the booking ledger, a sign stand. Each one's words are laid out to fit
  whole at a readable size for its kind (never split or cut), and `tests/restsigns.test.mjs` checks every one.
- **Tables:** each diner's table is somewhere in its evening (`MEALS`): laid for four, for two or three (the other
  places cleared: the bread basket and a bottle where they were), or finished (napkins crumpled, knife and fork
  together across the plate, a smear of the jus and crumbs, a drop of red on the cloth, the bill in its leather folder,
  chairs pushed back). The candle stands in the middle of each table (it stood in a wine glass before). Wine is poured
  to different levels. Chairs sit a little off true where people have sat. Date Night's diners sit only at laid places
  (`DINER_SEATS`, modes.js).
- **Food spots:** the table's food comes on the plate nearest the date table (that place's napkin is on someone's
  lap), and the extra spots foods.js adds round each one keep out of the glasses, candles, bottles, baskets and cards
  (`room.foodKeepOut`): food used to land in wine glasses and candles.

## New assets

- The way in: a pair of glazed mahogany entrance doors with a fanlight, push plates, kick plates and a beaded
  astragal, between fluted pilasters under a frieze and cornice, a brass threshold and a coir mat in a brass-edged
  well; the street behind the glass at its own scale (the far pavement just under eye height, a parked car).
- The toilets' door (four panels, lever on a backplate, finger and kick plates) with its plaque and a note for Ronnie.
- The menu in a frame by the door, a critic's review on the other side, a light over each.
- Bottles, bread baskets, bill folders, reserved cards on two of the booths.

## Research

Done during the pass (web): bar dimensions (counter ~1.07–1.1 m, stool seats 0.71–0.76 m, foot rail ~0.2 m,
underbar 0.76–0.86 m, aisle behind ≥ 0.9 m: dimensions.com, binwise, lightspeedhq, buildit.ca, foyr); UK food
premises guidance (food.gov.uk: a separate hand-wash basin, cleanable surfaces, extraction over the cooking line);
ISO 7010 safety signs (E001 exit, M011 wash hands, W017 hot surface); herringbone parquet (1:4 blocks laid at 45°).
From general knowledge, not looked up this time: a formal place setting (charger, knife right, fork left, dessert
cutlery above, glasses top right), the finished position of the knife and fork, a restaurant's entrance doors.

## Tests and checks

TBD (filled in at release).

## Performance

TBD (filled in at release).

## Remaining limitations

TBD.
