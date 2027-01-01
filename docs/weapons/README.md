# The guns, and how they're made

Models for a comedy game, seen from outside. The maker (CANVEY ARMS CO.) and everything written on them is made up.

## The rebuilt guns (the brief: `docs/guns.md`)

| Gun | Pictures | Triangles: own / near / far | Draws | Files |
|---|---|---|---|---|
| ASSAULT RIFLE (`monstor`) | `monstor_new.webp` (before and now), `monstor_moves.webp` (every moving part), `monstor.mp4`, `monstor_draft1.webp` on (each round) | 42,640 / 6,746 / 851 | 2 | 680 KB |

The limits: 45,000 / 7,000 / 900, 5 draws, about 450 KB a gun and 6 MB for all of them. `tests/weapons.test.mjs` holds them.

## How one's made

Everything is ours, made from nothing by the scripts in `tools/weapons/make/`. Nothing was downloaded but free tools:

- **Blender** as a Python module (`bpy`, GPL: the tool, not what's made with it), with numpy, scipy and Pillow. `python3 -m venv bl && bl/bin/pip install bpy numpy scipy pillow`.

One command makes a gun again, both files (about 5 minutes):

    BL=bl/bin/python tools/weapons/make/make.sh monstor /tmp/guns

`PAINT=1` only paints it again (40 s). `DRAFT=1` makes a quick one in the work folder. A third word, `0` or `1`, makes just that file.

1. **`<gun>.py`**: its real parts, each its own shape in metres (`shape.py` has the tools), what each is made of, and what it moves with. Made at four qualities: in full (200,000 triangles, never kept), your own, near, far. Every cut is checked for faces turned inside out.
2. **`bake.py`**: throws away what nobody could see, lays the rest out flat (`fit.py`), and casts the full one's shape, edges and corners onto it.
3. **`<gun>_look.py`** with `common.py` and `paint.py`: the surface, in real millimetres. Finishes, worn edges, scratches, soot, dust, grease, the words.
4. **`pack.py`**: one small file, `assets/weapons/<gun>_<tier>.gun`. Tier 0 is your own gun and the shop's. Tier 1 is everybody else's, near and far.

In the game: `js/weapons/baked.js` reads the file, `mat.js` draws it (the same one material as every gun, camos and all), `asset.js` picks the quality, `moves.js` moves the small parts and `anim.js` the magazine and the action.

## Looking at one

- `node tools/weapons/look.mjs <gun> out.png "az,el,wide,x,y,z" ...`: close up (`--old` the one it replaced, `--lod 1` other people's, `--bones '{"bolt":[0,0,0.05,0,0,0]}'`).
- `node tools/weapons/beside.mjs <gun> docs/weapons/<gun>_new.webp`: before and now, in Ronnie's hands and your own. `SKY='&sky=golden'` picks the light.
- `APART=1 .../make.sh <gun> /tmp/guns 0`, then `node tools/weapons/moves.mjs <gun> /tmp/guns/<gun>_apart/<gun>_0.gun docs/weapons/<gun>_moves.webp`: the moving-parts page (what goes where: `tools/weapons/apart/<gun>.json`).
- `node tools/weapons/film.mjs <gun> /tmp/film turn` (then `moves`, `mine`, `ronnie`, and `join docs/weapons/<gun>.mp4`): the film.

The older sheets (`<gun>_views.webp`, `<gun>_parts.webp`) are of the guns before: `tools/weapons/sheet.mjs`.
