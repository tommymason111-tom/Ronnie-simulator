# New bodies: notes from the second pair (Ronnie, Chloe)

Branch `claude/newbodies-b`, started from `claude/newbodies` (Lewis, and the method). Everything is behind `sessionStorage rs_newbody = '1'`.
Files: `make.py` makes a body, `holds.mjs` what it holds, `NEWBODY=1 tools/hands/fpfits.mjs` the guns in first person.

## One person, start to finish

Python needs numpy, scipy, pillow, opencv. `MESHOPT=` is a folder with meshoptimizer 0.22 in it. `RS_SS=rs_newbody=1` turns the new bodies on for any tool or test.

1. `python tools/rig/newbody/make.py <who> <finished model.glb> <work folder>` (40 s the first time, 3 s after a change to the bones only). Put the line it prints in `js/bodies.js`.
2. The arms' `line`: `RS_SS=rs_newbody=1 CLIPS=stand node tools/studio/everybody.mjs clips <dir> <who>`, then `python tools/studio/armlines.py <dir>`.
3. `node tools/rig/newbody/holds.mjs <who>` (30 s), `NEWBODY=1 node tools/hands/fpfits.mjs <who>` (30 s). Again whenever the hands change.
4. Everything made ahead out of a whole body, with `RS_SS=rs_newbody=1 MESHOPT=...` (the new ones are written beside today's as `<who>_body.*`), in this order:
   - `node tools/fives/lods.mjs <who>`, `TRIS=5300 node tools/fives/crowd.mjs <who>`, `TRIS=6900 node tools/fives/crowd.mjs --ref <who>` (across the football pitch, behind the fence, the ref)
   - `REST=3000 node tools/trolley/riders.mjs <who>`, `node tools/trolley/made.mjs`
   - `HEAD=1650 REST=1500 node tools/salad/drivers.mjs <who>`, `node tools/salad/cars.mjs <who> <who>2 <who>3 <who>4`
   - then `far: 1` in their line in `js/bodies.js`. Without it the game uses today's (no harm, but the old body is in the trolley and the car, and the full body is drawn across the pitch).
   - The trolley and driver tools keep what came out of the game in `/tmp/trolley-riders-new` and `/tmp/salad-drivers-new`: delete theirs after the body changes.
5. Look: `view.mjs` (today's left, new right), `does.mjs` (emotes, food, guns: today's above new; `CLOSE=1` for hands), `film.mjs` (the film).

## Changes to take back to Lewis's branch

Each is a commit of its own. Lewis's body was made before them and shows the first four faults.

- **Shoulders** (`bones.py shoulders`): with the arms up, the sleeves swelled, the shoulders sank and a gap opened at the collar.
- **Wrists** (`bones.py wrists`): a step all the way round where hand meets forearm whenever the wrist bent.
- **Elbows** (`bones.py evened`): `tests/elbows` failed (a triangle's side pulled to 4 times its length, a hard edge in the crease). Twelve turns of evening out is right; forty breaks it again.
- **The hands' length** (`make.py`, `HL`): the stand-in's 14 cm was written down for an 18 cm hand, and every hold goes by it.
- **No tint at load** (`js/ragdoll.js allToned`, `js/anatomy.js`): the load-time skin matching turned legs orange and shoes pink.
- **Cloth between the legs of shorts** (`thin.py calm`, `patched`): crumpled, inside out and flat grey in the finished model.
- **Picture size** (`sheet.py`, `make.py`): the new picture is the size of that person's own today (Lewis 2048x2048, Ronnie and Chloe 2048x1024), not always 2048x2048.
- **Faster picture layout** (`sheet.py`, same result).

How they stand never changes with any of the bone changes: the shape arms out is worked back from the finished model (`bones.py shaped`).

## Traps

- "NOT TODAY'S NOW, head 30 mm..." from `make.py` is a note, not a fault: the game keeps today's joints for those, so height, eyes and hit boxes don't move.
- `tests/run.mjs rig` also runs `rigdetail` and `rigview` (it matches the start of the name), and goes over 90 s. So do `blackbody` and `getup` whole: `BB=date|who|lost|net`, `PLACES=pub`.
- `everybody.mjs geo` overwrites its own file: use `clips`.
- Pictures that show today's body and aren't remade: `assets/portraits`, `assets/home`, `assets/ink`, and the 2nd to 4th cars' menu pictures (`pics.bin`; the driver is a few dots across). They want doing once, for everyone, when the bodies go live.
