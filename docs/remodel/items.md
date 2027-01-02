# New item models (Tripo): the recipe

The owner's 71 Tripo models (2026-12-21) go into the game one batch at a time, behind a switch until the owner says
they're the game's: `sessionStorage rs_newitems = '1'` (developer mode, MULTIPLAYER page, NEW ITEM MODELS (TEST)).
Switch off = the game exactly as before (tests/items.test.mjs checks it).

Batch 1 (2.31.448, 2026-12-21; labels from the reference pictures 2.31.449): every drink (cans, bottles, beer mats, pints, the empty glass), hamburger,
pepperoni_pizza_slice, sausage_roll. Batches 2+ follow the same steps below, item by item, with no judgement calls.

Owner's rules for these (2026-12-21): a remake REPLACES the old look where it's the same thing as a game item; one base
model per shape (can, bottle, mat, pint), many labels on it, a random one each time it's placed; the labels come FROM
THE REFERENCE PICTURES (round 2, the owner's change of mind: not drawn by the game): a variation with its own Tripo model
takes its own picture's label, laid on the base's print; one that only has a reference picture gets the picture
projected onto the base from a camera matched to it, its unseen back filled from the same artwork; sharp at phone size
(~4 px/mm all round); no difference in detail between foods or within a map; never lower visual quality for speed.

## Where things are

- Raw models: outside the repo (never commit them). `names.json` next to them has each model's agreed name, the game item
  it matches (`matchesGameId`), flags and its label references.
- `tools/items/build.mjs`: one model raw -> game-ready (`assets/items/<name>.glb`); `tools/items/items.json`: each
  model's settings. Needs `cd tools && npm install` once (sharp, gltf-transform, meshoptimizer).
- `js/newitems.js`: which game item (and variant) gets which model and label (`ITEMS`), loading (one download per base
  model, only for the place you're in: `preload`; the rest as they're needed: `whenReady`), materials, the far level.
- `tools/items/labels.mjs` + `tools/items/labels.json`: every label, made from its source into
  `assets/items/labels/<base>__<key>.webp` (`shape.mjs`: the base's shape and print, shared with build.mjs).
- `js/foods.js`: `sizedMesh` asks newitems first (`itemObject` for a drink, `newFood` for a food); `Item.newModel` /
  `remodel` swap a model in when it arrives; `itemParts` -> `displayParts` for dormant displays.
- `js/config.js`: the item types that only exist with the switch on (`lager`, `crushed`).
- `js/foods.js` `seat()`: a new model at rest stands on what it landed on by its own foot (not its physics ball), on a
  beer mat if one's under it; `js/levels/dormant.js` `add(..., { surf })` does the same for the level's own (pub.js mats,
  sauces, spirits; pubDress.js's full pints; clutter.js's garden cans and bottles; the Monster fridge).
- `tests/items.test.mjs`: every model loads, every item/variant gets it and has a hold, every label loads and isn't
  blank, mats flat and drinks on them (2 mm), a bite and a drink work, GPU memory under budget, switch off = as before.

## Steps for one model (do them in order)

1. **Find it in names.json.** Note `name`, `file`, `matchesGameId`, `type`, `flags`.
2. **Measure the old item's size** (if it matches a game item): start the game, spawn the item, read the close-up's
   bounding box in its own frame (before `FOOD_BIG`): size [x, y, z] and centre y. Batch 1's numbers are in
   `tools/items/items.json` (`fit.size`, `centre`).
3. **Add its entry to `tools/items/items.json`:**
   - `src`: the raw file's name, exactly (apostrophes included).
   - `kind`: `food` | `can` | `bottle` | `mat` | `pint` | `cup`.
   - `fit`: `{ "axis": "y", "size": [null, H, null] }` (scale so its height is the old item's) or `"axis": "xz"` with
     `[X, null, Z]` (a burger, a pizza slice: its footprint) or `"x"` (a sausage roll: its length); `free: true` scales
     each axis on its own (a beer mat: [0.105, 0.0032, 0.105]).
   - `rot`: [x, y, z] degrees, only if it isn't lying the game's way (food: bitten end to -z or +x as the old one).
   - `centre`: [0, y, 0], the old item's centre (from step 2).
   - `tex`: the picture's size: 1024 for food (eaten close up), 512 for drinks, 256 for a mat, 0 for none (the
     colours go into the points; the model's own picture is dropped).
   - `rot`: also turn it so its label faces +z (the front: the photo's camera looks from there). Check with a raw
     render from 4 sides (the Corona bottle, the mayo and the crushed can all had theirs at +x: `[0, -90, 0]`).
   - `print` (anything with a label): `{ "kind": "wrap", "y": [lo, hi], "maxNy": 0.5 }` = the band round it that
     gets the label, as fractions of its height (look at the reference picture: where the real label is); `maxNy`
     keeps the top and bottom faces out (0.5 a can, 0.6 a bottle or pint). A beer mat: `{ "kind": "disc" }`. A shape
     whose surface folds back on itself (a crushed can): `"kind": "atlas"` (its own uv, so no two folds share a place
     in the label; its picture is square, 768).
   - `glass` (a pint or glass): `{ "wall": 0.0022, "open": 0.9 }` = the drink inside is the model shrunk by `wall`
     metres, its top open above `open`; the print is the drink's (inside the glass); `"liquid": false` for an empty
     glass; `"keep": "green"` keeps a lime; `"levels": 60` a black point (a stout's near-black).
   - `split`: `[["cap", 0, 0.19]]` = a part of its own between those height fractions (coloured on its own by a
     variant's `tint`); a 4th number keeps only what's nearer the middle than that fraction of the widest radius (a
     straw through a lid: `["straw", 0.55, 1, 0.12]`).
   - `lod1`: the far level's share of triangles (0.35 default; 0.3 a mat).
   - `delight: { ref, strength, sigma, all, red }` (tools/items/build.mjs): takes out the pale wash Tripo paints down one
     side. It is measured on the model (a wide 3D blur), so no seams; blush and speckle stay; stalks and leaves (other
     connected parts) are left alone. Give `ref` (the natural colour) when a model is washed nearly all over. A food's
     `spec` and `tone` in js/newitems.js are how much shine and light its shop-display copies keep.
   - Food keys added with the sweet, fruit and veg batch: `rot` may be a list of turns, one after another; `fill: true`
     closes a raw model's small holes (an open piece gets no cut face when bitten, and is drawn twice over); `lod1`/`lod2`
     on a food shown in numbers (Lidl's bins and crates): its own two lighter levels, used by the displays when its
     `ITEMS` entry says `show: true` (`inside`: the colour of a bite's cut face).
4. **Build it:** `cd tools && RAW=<raw folder> node items/build.mjs <name>`. It prints raw KB, triangles, far
   triangles, KB out, picture. Expect drinks 40-180 KB, food 120-170 KB.
5. **Wire it in `js/newitems.js` `ITEMS`:** the game type -> `{ food: '<name>', surf: [shine, pores] }` for food
   (surf as the old food's `foodMat` numbers), or `{ n: <variants>, at: (v) => ({ model: '<name>', label: '<key>',
   tint: { part: '#hex' } }) }` for anything else (`null` from `at` keeps that variant's old look). Add the type to
   `PLACES` (or `EVERYWHERE`) in `preload` if a place shows it from the start. A NEW item type (not in `FOODS` yet):
   add it in `js/config.js`'s switch-on block, a grip in newitems' switch-on block (`defineGrip`), and to `OLD_OF` in
   `js/foods.js` (the old shape it falls back to).
6. **Make its labels** (`tools/items/labels.json`, one entry per variation: `"<key>": { "base": "<model>", "from": ... }`),
   then `cd tools && RAW=<raw folder> node items/labels.mjs <key ...>` (`PNG=<dir>` also writes each label and a
   `_fit.png`: the reference picture with where the model's points land on it, in pink, and the box, in green).
   - `"from": "self"`: the base's own picture (its own Tripo model, already labelled all round).
   - `"from": { "photo": "<reference .png>" }`: the reference picture projected from the front (+z), the camera tilted
     15 degrees (`phi`; a mat's is fitted), scaled to the item's box in the picture (found on the plain background;
     `box: [x0, y0, x1, y1]` when it's wrong: a shadow, a lime). Its baked-in shine is evened out (column by column)
     and the unseen back is the front again half a turn on (cans, bottles: like the real thing), gaps mirrored in.
     `"back": "<key>"` takes the back from another label instead (a crushed can: its flat can's print). Use a photo
     even where the variation has its own model when its own picture is the blurrier (round 2: most of them).
   - `"from": { "label": "<key>" }`: another label as it is (same wrap).
   - `"levels": 30`: a black point (a Guinness photo's grey to near-black).
   Labels are about the source's resolution: a wrap 768 (1024 past 250 mm round) by the band's height, a mat 1024x512
   (left half the top, right half the underside, mirrored so it reads right when turned over), an atlas 768x768; WebP q90.
7. **Look at it:** the close-up sheet (every item and variant in the pub, front on, 390x844 phone) and one shot of it
   on a table and in a hand (first and third person), the reference picture beside it, and its back. Fix the box or
   tilt (`_fit.png`), the band (`print.y`), the model's turn (`rot`), the glass (`opacity` in `glassMat`).
8. **Bump `VER` in `js/newitems.js`** whenever an `assets/items/*.glb` or a label changes (the downloads' cache-buster).
9. **Test:** `cd tests && node run.mjs items` (add the new items to its expectations if a count changes), then `lint`,
   `cans`, `bites`, `heldpose`, `grips`. Then release (CLAUDE.md).

## Numbers (batch 1, the pub, 390x844, 2026-12-21)

- Downloads: 17 base models 1.9 MB (raw 9.8 MB for the same models; the pub fetches 15 of them, 1.8 MB); the whole game load 74.2 -> 76.1 MB.
  Round 2: + 24 labels 1.6 MB (WebP), downloaded with their base model.
- GPU memory, every new item loaded and shown at once (a worst case): batch 1 ~58 MB; round 2 ~97 MB (labels from the
  reference pictures at ~4 px/mm 64 MB: the 24 of them, all round, mipmapped). The GPU only gets what's drawn.
- Frame (headless software GL): median 18.0 -> 20.6 ms, with 24 more drinks on the pub's tables when it's on.

## The look-over of all 66 (2026-12-23, upright phone, new beside old: branch `claude/x-items-sheets`)

- After `labels.mjs`: `python3 tools/items/labelgaps.py <key>` (once per fresh label) takes the photo's grey background off the cans' and
  the whiskey's sides. A model already built: `node items/build.mjs --relight <name>` takes its pale wash out (its `delight`), once.
- Food rests on what it lands on by its own foot (`foods.js seat()`). The old food still hovers 2-8 cm up.
- Search & Destroy has no food, so it doesn't fetch the food's models (`newitems.js want`, `restModels`).
- A room with one player on the new models: `mpsync.js PLAIN` (a lager is a pint, a crushed can a can, for the others);
  things only the new models build in are `own`, last in `dormant.js`'s list. `tests/itemsroom.test.mjs`.

## Not done yet / known

- The pub's decoration: full pints (pubDress.js), the mats, sauces, whisky, the Monster fridge and the garden's cans and
  bottles (clutter.js) are the new models; half-drunk and empty glasses, halves, wine and the bar's shelves are still
  drawn (no new model for a part-drunk glass).
- Heinz and Jack Daniel's: the back's gaps are mirrored from the front's edges (bits of the label show reversed round
  the side). The Corona bottle and Hellmann's use their own model's label (blurrier than the photos).
- Condiments other than ketchup and mayo, and spirits other than whisky, keep their old look (no model).
- The savoury food (2026-12-23): the garden's pizza boxes (shut: `pizza_box`; open: `pepperoni_pizza`) and crisp packets
  (all the one blue Walkers bag now: the old four flavour colours are only with the switch off) are levels/clutter.js's
  `sceneParts`. The fridge's, Ronnie's room's and the loading scene's pizza boxes are still drawn. A flat pack seen at a slant
  takes its label by its four corners (labels.mjs `from.quad`; `from.top` for a box's lid).
- `red_soda_cup` is built (cup, lid and straw split and coloured) but not used: the game's soft drink is a clear
  tumbler whose drink level goes down as you drink.

## The last five (2026-12-23, the owner: "Add the missing 5")

Everything the owner sent (72 models and 83 pictures on `claude/incoming-items`, 82 different objects) is now in behind the switch:
- `ice_cream_cone`: only a picture was sent, so its raw model is made by `tools/items/icecream.mjs`, measured off that picture. A Tripo one can replace it: change `src` in items.json and build.
- `wooden_chair_red`: every third pub chair (variant 2). `drop` in items.json takes out a stray spindle Tripo left floating behind its back.
- `wooden_stool_cream`: every other bar stool. `magazine`: a ninth one on Lidl's racks beside the game's eight (its cover is as blurry as the picture sent).
- `red_soda_cup`: the pub's Coke (soft 0); Fanta stays in the paper cup. Its label is drawn (`from: { panel }` in labels.json): Tripo's picture was streaky and had no white panel.
