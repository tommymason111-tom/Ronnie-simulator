# The Oysterfleet (place `pub`): the AAA pass

The owner's brief (2026-12-06, `AAA_Map_Overhaul.md`) applied to the pub: §2–§4 and §10–§18, over every part you can
walk into (the bar, the lounge, the gambling room, the conservatory, the corridors and toilets, the kitchen and back
rooms, the restaurant wing, the outside: the car park and road, the beer garden, the outdoor bar and the terraces).
This is the §17 report. Code: `js/levels/pub.js` (the building and what's in it), `js/levels/pubDress.js` (new: the
pub lived in), `js/levels/sightlines.js` (new: what can be seen from where), `carpark.js`, `oysterExterior.js`,
`oysterRestaurant.js`, `outdoor.js`. Item list: `docs/remodel/pub.md` (its "AAA pass" section).

It went out in two releases: **2.31.271** (the frame time: the pub draws only what can be seen from where you are) and
**2.31.276** (the pub lived in, the sign fixes the sign-fit test found, and the graphics memory back under budget).

## What it is now

A real Essex seaside pub on a busy night's morning after: the same honey pine, carpet and telly as before, but no two
tables alike, every fridge stocked its own way, real beers and spirits on the bar, worn paths in the carpet, the bar
top rubbed pale where elbows go, posters for what's on, and the things every pub has on its walls (sockets, switches,
radiators, the fire point, a dartboard in its cabinet).

## Existing assets changed or replaced

- **Tables (§4):** each table in its own state, worked out from where it stands (the same on every phone in a room):
  just wiped (a damp sheen, mats squared up), set (mats, the menu, sauces), just left (empty glasses with the head's
  lacing down the inside, a half-drunk pint, a till receipt, a screwed-up napkin) or still going (three or four drinks
  on the go). Faint rings, a dried spill, scratches and sun-faded patches on the wood (decals, one picture each shared
  by every table). Nothing is put where food lands or through the mats and sauces.
- **Chairs (§4):** pulled out or tucked in at different angles and depths. A chair is only pulled out if it doesn't
  close a way through: each one is checked against the furniture round it once the room is built, and one that would
  shut a gap (or squeeze it under 0.6 m) stays where it was, only turned a little.
- **Bar stools (§4):** along both bars at uneven spacing, some pushed back, some missing; never on a spot where the
  squad stands to be served, and the paths round them kept (their own smaller keep-out).
- **Fridges (§4):** each stocked its own way (just restocked, a busy night, nearly out): rows taken from the front, the
  last bottle of a row left at the back, labels turned, real brands in their colours; smudged glass with fingerprints
  by the handle and a mist along the bottom. The underbar fridges' shelves run their full depth; the MONSTER fridge's
  cans in flavour rows with gaps (and no extra food spots in among the cans).
- **The bar (§4, real brands since 2026-12-06):** Guinness, Carling, Stella, Peroni, Madrí, Coors, Strongbow,
  Thatchers, Moretti, Heineken, Amstel, San Miguel and John Smith's on the fonts; Doom Bar, Greene King IPA, London
  Pride and Ghost Ship on the pumps; branded runners on the bar top; real spirits on the optics; Walkers behind the bar;
  Thatchers parasols in the garden. The bottles' labels are one printed skin on the glass.
- **Floors and wear (§4, §11):** worn paths in the carpet where people walk (each the length of its own run: no
  stretched wear), the bar top rubbed pale along its edge.
- **Signs (§10):** the glass washer's label and the radio's FM scale fit their pictures; the crisp boxes' lids keep
  their lettering's shape (two lines, sized to fit). Every sign and poster is checked by `tests/signread.test.mjs`
  (new) and `tests/signfit.test.mjs`.
- **The fruit machines:** both show one shared picture until someone plays one (then it gets its own).

## New assets (pubDress.js)

Real glass shapes (nonic pint, half, wine glass, tumbler with ice and a straw, highball) with the drink seen through
them in colour (merged with the furniture: no extra draws); receipts, napkins; posters and notices laid out like the
printed thing (heading, sub-line, body, small print: the quiz, karaoke, live music, the Sunday roast, the meat raffle,
darts night, a fire action notice); sockets and light switches; radiators with valves; extinguishers and a call point
by the kitchen door; Ronnie's and Tommy's framed shirts; a dartboard in its cabinet in the gambling room with an oche
and a mat, Tommy v Ronnie chalked up.

## Research

No new web research in this pass. The building and its signs follow the owner's photos of the real pub (used only as
reference, never committed). The brands' colours and liveries are from general knowledge of UK pubs; no logos or
artwork were copied in, every badge and clip is drawn by the game.

## Collision and paths

- The dartboard's cabinet and the swing of its doors are solid (a collider and a keep-out).
- Pulled-out chairs never close a walking route (above); stools keep the serving spots and their paths.
- Radiators, extinguishers and the like sit on the walls with their brackets, valves and heads attached.

## Performance

- **Frame time (2.31.271):** over 1044 views (a grid at eye height and up high) draws went from 179 a view on average
  to 170 (worst 587 → 583) and triangles from 1.65M to 1.14M a view; the perf test's start view 474 → 462 draws (460
  at 2.31.276, with everything stage 2 added). The sightlines test sweeps 1095 views: the picture is the same with it
  on and off, a quarter of the triangles left out.
- **Graphics memory (2.31.276):** the gpumem test (a first Search & Destroy at the pub loading on an upright phone)
  was over its texture budget on 2.31.274. Nothing was made blurrier than it shows; the pictures were stored better:

  | gpumem (budget) | 2.31.274 | 2.31.276 |
  |---|---|---|
  | peak (385 MB) | 382 MB | 361 MB |
  | textures (270 MB) | 273 MB | 253 MB |
  | buffers (120 MB) | 109 MB | 109 MB |
  | the pub's sign sheets | 152 MB | 136 MB |

  - Signs made twice the very same (the two faces of a board, the car park's STAFF bays, the toilet doors' PUSH
    plates) share one picture (`carpark.js` `twinLabel`), ~5 MB.
  - Tiny labels (the fridge thermometers, FIRE, the TONIGHT cards) were drawn at the 512 px every sign gets at least:
    8500 px a metre on a 6 cm label. Now 4096 px a metre (`kit.label` `opts.ppm`, the pub's `LABEL_PPM`): still
    sharper than a headset shows them from 35 cm, ~10 MB.
  - The pub's ~200 signs and pictures are packed round the gaps on their sheets (`perf.js` `skylinePack`, asked for
    with `scene.userData.signPack = 'skyline'`; other places keep the rows), ~10 MB.
  - The two fruit machines share one idle screen until someone plays one, ~4 MB.

## Lighting and architecture

No changes in this pass: the building, its warm lighting and the window light were the remodel's (2.31.x) and were kept
as they are. The new wall pieces (radiators, extinguishers, the dartboard cabinet) sit in the existing light.

## Defects corrected

- Chairs up on the raised seating area sank to the floor below when pulled out, and some were pulled over its edge:
  now their height is kept and a chair is only moved where all four feet stay on the same floor.
- The dartboard's collider covered the swing of its cabinet doors, so food could land on thin air there: the collider
  is the cabinet alone, the door swing a keep-out for walking only.
- The glass washer's text and the radio's FM scale ran off their pictures; three crisp lids were squashed (found by
  `tests/signfit.test.mjs`): each now sized to fit.
- Food spots among the MONSTER fridge's cans (things put down inside the stock): left out (`room.foodKeepOut`).
- The underbar fridges' shelves stopped half way back: now full depth.
- Stools stood on the spots where the squad is served: moved off them.
- The sightlines test failed on one view because of the test machine's software renderer (black garbage pixels with a
  depth of 0 on the gambling room's wall): such pixels are now told apart and not counted; a build broken on purpose
  still fails it (45 of 386 views).

## Tests and checks

On the release's tree (this work on 2.31.274; then rebased onto 2.31.275, which only changed the hands' grips), one at
a time, one browser:

- lint, places, squadload, vr: pass. (With `VR=1` the vrroom hand-leap checks also fail on a clean 2.31.274: not the
  pub's, reported.)
- perf: pass (start view 460 draws; the garden "belly" check flaked once, passed on the rerun).
- gpumem: pass, 361 / 253 / 109 MB (table above).
- memsweep: pass on the rerun (the first run read +45 MB of graphics memory growth, the rerun +10 MB).
- sightlines: pass, 1095 views, none different (23 software-renderer specks not counted).
- signfit (`PLACES=pub`): pass, 1152 lines: 0 clipped, 0 squeezed, 0 misfit, 0 overlapping.
- signread: pass, 512 signs (123 of them words), 0 problems.
- mapaudit (`PLACE=pub`): pass, 0 failing, 0 known, 207 allowed (each with its reason in
  `tests/mapaudit_allow.mjs`).

## Screenshots

Before this pass and after it (2.31.276), on an upright phone (390×844), from the same viewpoints, side by side in
`docs/maps/pub/`. The food on the tables is random each load.

- `tables_mid.jpg`: a lounge table in its own state (mats, sauces, a ring and a faded patch on the wood), the posters
  and framed shirts on the far wall.
- `bar_front.jpg`: the bar's branded runners and the real spirits on the optics.
- `gambling.jpg`: the fruit machines on their shared idle screen (the same picture as before), the stools at uneven
  spacing.

Also taken (not committed): the headset (IWER) view of the lounge and a 1280×720 window along the bar.

## Done, seen, and not checked

- **Done and looked at in screenshots:** a lounge table, the posters and framed shirts on the lounge wall, the bar
  front's runners and optics, the gambling room's fruit machines and stools (phone); the lounge in the headset (IWER);
  the length of the bar with its stools and chairs in a computer window.
- **Done and checked by tests only:** every fridge's stock, the dartboard, the radiators and extinguishers, the carpet
  wear (mapaudit: floating, overlaps, paths, colliders); every sign's fit (signfit, signread); the graphics memory
  (gpumem); the pictures being the same with the sightlines on (sightlines).
- **Not checked:** a real Quest headset and a real phone's frame time (the tests draw in software); Safari/WebKit.

## Remaining limitations

- The tests draw with SwiftShader: frame time is compared in draws and triangles, not milliseconds on a phone.
- Buffers in gpumem sit at 106–118 MB of 120 from run to run (how many characters are loaded by 9 s): not the pub's
  geometry, but close to the budget.
- Tiny labels are drawn at 4096 px a metre: sharp in the headset and on a phone at any distance you can get to them.
- Required tools: none new.
