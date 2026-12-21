# New item models (Tripo): the recipe

The owner's 71 Tripo models (2026-12-21) go into the game one batch at a time, behind a switch until the owner says
they're the game's: `sessionStorage rs_newitems = '1'` (developer mode, MULTIPLAYER page, NEW ITEM MODELS (TEST)).
Switch off = the game exactly as before (tests/items.test.mjs checks it).

Batch 1 (2.31.x, 2026-12-21): every drink (cans, bottles, beer mats, pints, the empty glass), hamburger,
pepperoni_pizza_slice, sausage_roll. Batches 2+ follow the same steps below, item by item, with no judgement calls.

Owner's rules for these (2026-12-21): a remake REPLACES the old look where it's the same thing as a game item; labels on
cans, bottles, beer mats and pint glasses are DRAWN BY THE GAME (one base model per shape, many labels on it, a random one
each time it's placed); real brand names and logos allowed, drawn not pasted; no difference in detail between foods or
within a map; never lower visual quality for speed.

## Where things are

- Raw models: outside the repo (never commit them). `names.json` next to them has each model's agreed name, the game item
  it matches (`matchesGameId`), flags and its label references.
- `tools/items/build.mjs`: one model raw -> game-ready (`assets/items/<name>.glb`); `tools/items/items.json`: each
  model's settings. Needs `cd tools && npm install` once (sharp, gltf-transform, meshoptimizer).
- `js/newitems.js`: which game item (and variant) gets which model and label (`ITEMS`), loading (one download per base
  model, only for the place you're in: `preload`; the rest as they're needed: `whenReady`), materials, the far level.
- `js/labels.js`: every label (`LABELS`), drawn in millimetres on the item.
- `js/foods.js`: `sizedMesh` asks newitems first (`itemObject` for a drink, `newFood` for a food); `Item.newModel` /
  `remodel` swap a model in when it arrives; `itemParts` -> `displayParts` for dormant displays.
- `js/config.js`: the item types that only exist with the switch on (`lager`, `crushed`).
- `tests/items.test.mjs`: every model loads, every item/variant gets it and has a hold, every label isn't blank, a bite
  and a drink work, GPU memory under budget, switch off = as before.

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
   - `print` (anything with a drawn label): `{ "kind": "wrap", "y": [lo, hi], "maxNy": 0.5 }` = the band round it that
     gets the label, as fractions of its height (look at the reference picture: where the real label is); `maxNy`
     keeps the top and bottom faces out (0.5 a can, 0.6 a bottle, 0.8 a crushed can). A beer mat: `{ "kind": "disc" }`.
   - `glass` (a pint or glass): `{ "wall": 0.0022, "open": 0.9, "paint": [0.12, 0.86] }` = the drink inside is the
     model shrunk by `wall` metres, its top open above `open`, its baked-in print painted out between `paint`
     fractions; `"liquid": false` for an empty glass; `"keep": "green"` keeps a lime.
   - `split`: `[["cap", 0, 0.19]]` = a part of its own between those height fractions (coloured on its own by a
     variant's `tint`); a 4th number keeps only what's nearer the middle than that fraction of the widest radius (a
     straw through a lid: `["straw", 0.55, 1, 0.12]`).
   - `lod1`: the far level's share of triangles (0.35 default; 0.3 a mat).
4. **Build it:** `cd tools && RAW=<raw folder> node items/build.mjs <name>`. It prints raw KB, triangles, far
   triangles, KB out, picture. Expect drinks 40-180 KB, food 120-170 KB.
5. **Wire it in `js/newitems.js` `ITEMS`:** the game type -> `{ food: '<name>', surf: [shine, pores] }` for food
   (surf as the old food's `foodMat` numbers), or `{ n: <variants>, at: (v) => ({ model: '<name>', label: '<key>',
   tint: { part: '#hex' } }) }` for anything else (`null` from `at` keeps that variant's old look). Add the type to
   `PLACES` (or `EVERYWHERE`) in `preload` if a place shows it from the start. A NEW item type (not in `FOODS` yet):
   add it in `js/config.js`'s switch-on block, a grip in newitems' switch-on block (`defineGrip`), and to `OLD_OF` in
   `js/foods.js` (the old shape it falls back to).
6. **Draw its labels in `js/labels.js` `LABELS`** (copy the nearest one): `kind` wrap / disc / glass; `bg` a colour,
   `'prof'` (the item's own colours behind it), `'silver'`; `back: true` draws it on the back too (a can); `ends: true`
   plain metal shoulders (a 330 can). Draw in mm: x right, y DOWN, 0 = the item's middle height, front = x 0. Use
   brands.js `text`, `SCRIPT/SERIF/SANS`, the helpers at the top. Size and place it with `fit: [k, from, to]` (k times
   as big, the drawing's height `from` mm put at `to` mm) until it matches the reference picture.
7. **Look at it:** the close-up sheet (every item and variant in the pub, front on, 390x844 phone) and one shot of it
   on a table and in a hand (first and third person). Fix the label's size/place (`fit`), the band (`print.y`), the
   glass (`opacity` in `glassMat`), a stout's darkness (`deep`).
8. **Bump `VER` in `js/newitems.js`** whenever an `assets/items/*.glb` changes (the downloads' cache-buster).
9. **Test:** `cd tests && node run.mjs items` (add the new items to its expectations if a count changes), then `lint`,
   `cans`, `bites`, `heldpose`, `grips`. Then release (CLAUDE.md).

## Numbers (batch 1, the pub, 390x844, 2026-12-21)

- Downloads: 17 base models 1.9 MB (raw 9.8 MB for the same models; the pub fetches 15 of them, 1.8 MB); the whole game load 74.2 -> 76.1 MB.
- GPU memory, every new item loaded at once: ~58 MB (foods' 1024 pictures 17 MB, drinks' 512s 14 MB, 26 labels 26 MB);
  the pub's whole meter 580 -> 621 MB before labels were cut to ~3 px/mm and glass prints cropped.
- Frame (headless software GL): median 18.0 -> 20.6 ms, with 24 more drinks on the pub's tables when it's on.

## Not done yet / known

- The pub's decoration (clutter cans and bottles, pubDress glasses) still uses the old drawn ones.
- Condiments other than ketchup and mayo, and spirits other than whisky, keep their old look (no model).
- `red_soda_cup` is built (cup, lid and straw split and coloured) but not used: the game's soft drink is a clear
  tumbler whose drink level goes down as you drink.
- Beer mats dropped loose rest on the physics sphere, a little above a table (as the old ones did).
