# Remodel: the shared builders (every map)

The builders more than one map uses, left out of the per-map remodels (pub.md, shop.md, garden.md, restaurant.md: the
rows marked "shared pass") and brought to detail 5 here in one pass, so every map gets them at once. Same 1–5 scale as
`docs/remodel/shop.md`; target 5 (the owner, 2026-12-04: nothing plainer than the most detailed thing on the map).

Budgets count on every map (pub graphics memory and buffers are nearly full, garden shadow casters 123 of 145), so the
detail here comes from the shared pictures (redrawn at the same sizes: no more memory), shader work per pixel (no
memory) and instancing, never from new meshes or casters. Checked each batch with perf (every map), gpumem (pub) and
a per-map memory run (scratchpad `mem.mjs`, the gpumem meter in roam on an upright iPhone).

Status: `todo` · `done (2.31.x)` = remodelled · `skip` = flat prints.

Sheets: `scratchpad/remodel/shared/` (`before/`, `after-N/`, a `sheet.png` in each).

## Rows
- [x] Floors (every k.floor: pub carpets / tiles / boards, the shop's tiles and concrete, the garden's cabin boards,
  loo concrete and rug, the restaurant's boards and carpets, the car parks' tarmac, paving and flags) — kit.js `floor`,
  `tileTex`, `woodTex`, `carpetTex` — 2–3 → 5 — done (2.31.205): the pictures redrawn at their old sizes and on their
  old grids (gardenfit6 lays joints on them): tiles each their own tone with a speckled glaze, a bevel lit on two sides
  and shaded on two, grime in the grout, chipped corners, a hairline crack; boards each their own tone, grain with knots,
  staggered butt joints with their nails, a lit and a shaded arris, scratches; carpet a woven pile in rows, the pattern
  woven in with a soft edge and a lit top, tufts straying over it, brushed tracks, fluff and grit. Every floor gets its
  relief from its own picture (restaurant too, which had none) and wear worked out per pixel in the world (`floorWear`):
  dust and grime along its edges, patches walked lighter or darker that never repeat with the picture. pub.js `flr`
  (the pub's own polygon floors) and the pub's own woven carpet picture are the pub's, not shared.
- [x] Glowing bulbs (candles, sconces, chandeliers, pendants, downlight lenses) — kit.js `Kit.lamp` — 4 → 5 — done
  (2.31.205): a glass bulb (a globe drawn in to its neck, inside the old ball so it fits every fitting), white-hot where
  you look into it and the lamp's colour toward its slanted edges, a frosted band, the neck's thicker glass a shade
  deeper (`bulbGlow`, one program, still one draw a level).
- [x] Products on the shelves (shop) — stock.js `shapes` and pictures — 4 → 5 — done (2.31.205): still instanced, one
  draw a design and patch. Tins with three rolled ribs in the body (the label shaded over them), cans with a ring-pull
  and its rivet, milk with its handle, knurled bottle caps with a tamper ring, knurled jar lids (`latheMore` keeps each
  picture where it was; `withParts` merges the small parts into the design's own shape). The fine print drawn over each
  picture at its size (`fine`): barcode and small print on the back of every label, the label's overlap seam; bags
  crinkle highlights, crimp teeth and seal lines; boxes a printed border, a weight and a recycling mark; cereal the
  lid's fold and tuck slot; box sides a barcode and the nutrition table.
- [x] Round bushes, hedges, cones (every outdoor map, the restaurant's planters) — outdoor.js `leafyBall`,
  `leafyHedge`, `leafyCone`, `leafMat` — 4 → 5 — done (2.31.205): the shared leaf picture (same size, same cards, the
  same layout dice) has the twigs the leaves grow on showing in the gaps, each leaf folded on its midrib (a lit half and
  a shaded half) with side veins, serrated edges on the small leaves, the odd yellowed, browned or nibbled leaf. A hedge
  with no core picture of its own gets a shared one (packed leaves on twigs, tinted its old core colour) instead of a
  flat green block.
- [x] Memory won back (2.31.205): kit.js's shared pictures (`tileTex`, `woodTex`, `carpetTex`, `brickTex`, `tngTex`,
  `oakPanelTex`, `booksWallTex`) are made once per set of arguments and handed out as clones (each its own repeat, one
  upload on the chip), so the pub's and the Oysterfleet's wall tiles, quarry tiles and the like stop uploading copies.
  gpumem (S&D pub, upright iPhone): 368MB (textures 261, buffers 107) at 2.31.204 → 360MB (255, 105) with this pass.
  Biggest things left on the pub's chip (not shared builders): the sign sheets (~150MB, perf.js) and the characters'
  1024² skins.
- [ ] Signs and printed labels — kit.js `label`, sign sheets — skip (flat prints, as in every map's list; their frames
  and boards are the maps' own items)
