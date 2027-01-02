# The guns, and how they're made

Models for a comedy game, seen from outside. The maker (CANVEY ARMS CO.) and everything written on them is made up.

## The rebuilt guns (the brief: `docs/guns.md`)

For each: `<id>_new.webp` (before on the left, now on the right: alone, in Ronnie's hands, in your own), `<id>_moves.webp` (in pieces, and every moving part first and last), `<id>.mp4` (the film), `<id>_draft1.webp` on (each round).

| Gun | Triangles: own / near / far | Draws | Files | Pictures in a phone's memory while it's in your hands |
|---|---|---|---|---|
| ASSAULT RIFLE (`monstor`) | 42,640 / 6,756 / 851 | 2 | 564 KB | 7.2 MB |
| SNIPER RIFLE (`sausage`) | 44,939 / 6,724 / 846 | 2 | 538 KB | 7.2 MB |
| PUMP SHOTGUN (`beans`) | 31,077 / 6,018 / 873 | 1 | 359 KB | 7.2 MB |
| REVOLVER (`mustard`) | 29,999 / 6,794 / 867 | 2 | 329 KB | 3.5 MB |
| 9MM PISTOL (`ketchup`) | 16,710 / 3,745 / 766 | 2 | 307 KB | 3.5 MB |
| SMG (`cheese`) | 28,493 / 6,777 / 848 | 2 | 436 KB | 7.2 MB |
| MACHINE PISTOL (`brown`) | 24,144 / 5,255 / 865 | 2 | 346 KB | 3.5 MB |
| BATTLE RIFLE (`baguette`) | 44,969 / 6,770 / 850 | 2 | 600 KB | 7.2 MB |
| CROSSBOW (`xbow`) | 44,347 / 5,964 / 738 | 2 | 520 KB | 7.2 MB |
| MINIGUN (`gravy`) | 42,207 / 5,782 / 523 | 2 | 450 KB | 7.2 MB |
| GRENADE LAUNCHER (`scotch`) | 44,447 / 6,757 / 851 | 2 | 531 KB | 7.2 MB |
| ROCKET LAUNCHER (`rpg`) | 40,000 / 6,771 / 855 | 2 | 425 KB | 7.2 MB |
| FLAMETHROWER (`flamer`) | 33,841 / 5,955 / 693 | 2 | 471 KB | 7.2 MB |

The PING PONG BAT (`bat`, GUN GAME's last step, `js/gunbat.js`) is made the same way: about 3,900 triangles, 109 KB.

All their files, the bat too: 6,070 KB (limit 6,144). In a round on a phone your own gun's picture is made 1536 dots across (a sidearm's 1024), already finer than the screen shows it in your hands; the GUN LOCKER and a computer have all 2048 (js/weapons/baked.js, lean). The big pictures go again when the gun's put away for good.

The limits: 45,000 / 7,000 / 900, 5 draws, about 450 KB a gun and 6 MB for all of them. `tests/weapons.test.mjs` holds them.

## How one's made

Everything is ours, made from nothing by the scripts in `tools/weapons/make/`. Nothing was downloaded but free tools:

- **Blender** as a Python module (`bpy`, GPL: the tool, not what's made with it), with numpy, scipy and Pillow. `python3 -m venv bl && bl/bin/pip install bpy numpy scipy pillow zopfli`.

One command makes a gun again, both files (2 minutes for a pistol, 5 for a rifle). If its near shape's been made again, its saved holds have to be too: `ONLY=<gun> node tools/hands/fpfits.mjs`.

    BL=bl/bin/python tools/weapons/make/make.sh monstor /tmp/guns

`PAINT=1` only paints it again (40 s). `DRAFT=1` makes a quick one in the work folder. A third word, `0` or `1`, makes just that file. `lean.py` takes the small bevels and the extra sides off a gun's near and far versions by itself (`lean.tools()` at the top, `lean.all(globals())` at the end: see `xbow.py`). `GUNS=xbow,gravy node run.mjs weapons` tests only those.

1. **`<gun>.py`**: its real parts, each its own shape in metres (`shape.py` has the tools), what each is made of, and what it moves with. Made at four qualities: in full (200,000 triangles, never kept), your own, near, far. Every cut is checked for faces turned inside out.
2. **`bake.py`**: throws away what nobody could see, lays the rest out flat (`fit.py`), and casts the full one's shape, edges and corners onto it.
3. **`<gun>_look.py`** with `common.py` and `paint.py`: the surface, in real millimetres. Finishes, worn edges, scratches, soot, dust, grease, the words.
4. **`pack.py`**: one small file, `assets/weapons/<gun>_<tier>.gun`. Tier 0 is your own gun and the shop's. Tier 1 is everybody else's, near and far.

In the game: `js/weapons/baked.js` reads the file, `mat.js` draws it (the same one material as every gun, camos and all), `asset.js` picks the quality, `moves.js` moves the small parts and `anim.js` the magazine and the action.

**Packed tighter:** `python tools/weapons/make/squeeze.py <gun file> 36 30 28` packs a finished file again without its maker's work folder (the five from the other two computers; about one step in 255 off on average). All together: 5,951 KB of the 6,144 allowed.

**All thirteen in one film:** `node tools/weapons/all.mjs <work folder> docs/weapons/all.mp4`, cut from each one's own film.

**Your own view, the straight wrist:** `fp_wrist.jpg`, before and now. **Front grips:** `hand_front_grips.jpg`.

**Who holds what how:** `hands_everybody.jpg` is all sixteen people (the new bodies) with the ASSAULT RIFLE, the 9MM PISTOL and the SMG: from the left, from the right, and their own view. `hand_under.jpg`, `hand_pistol.jpg` and `hand_smg.jpg` are Ronnie's close up, before and now.

## Looking at one

- `node tools/weapons/look.mjs <gun> out.png "az,el,wide,x,y,z" ...`: close up (`--old` the one it replaced, `--lod 1` other people's, `--bones '{"bolt":[0,0,0.05,0,0,0]}'`).
- `node tools/weapons/beside.mjs <gun> docs/weapons/<gun>_new.webp`: before and now, in Ronnie's hands and your own. Plain daylight unless `SKY='&sky=...'` says.
- `APART=1 .../make.sh <gun> /tmp/guns 0`, then `node tools/weapons/moves.mjs <gun> /tmp/guns/<gun>_apart/<gun>_0.gun docs/weapons/<gun>_moves.webp`: the moving-parts page (what goes where: `tools/weapons/apart/<gun>.json`).
- `node tools/weapons/film.mjs <gun> /tmp/film turn` (then `moves`, `mine`, `ronnie`, and `join docs/weapons/<gun>.mp4`): the film.

The older sheets (`<gun>_views.webp`, `<gun>_parts.webp`) are of the guns before: `tools/weapons/sheet.mjs`.
