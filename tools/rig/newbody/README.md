# A new body, into the game

From somebody's finished model (natural body, own clothes on: `tools/rig/body/`) to them in the game, behind `sessionStorage rs_newbody` (`'1'` on, `'0'` off). Anybody without a line in `js/bodies.js` is as they were. Lewis was first (1 January 2027).

## Do this (`W`: a work folder outside the repo, 40 MB; about 15 minutes of machine time, then looking and fitting)

Needs python's numpy, scipy, pillow and opencv, and `MESHOPT=<a folder with meshoptimizer 0.22 in it>` for step 4. `RS_SS=rs_newbody=1` in front of any tool or test turns the new bodies on in it.

1. `python3 tools/rig/newbody/make.py <who> <their finished .glb> $W` (a minute; 3 s again if only the bones' code changed). Writes `assets/squad/<who>_body.glb` and prints their line. A fourth number: how many triangles (52000).
2. Put the line it prints in `js/bodies.js` `NEW_BODIES`, then `node tools/rig/newbody/line.mjs <who>` and add what that prints to it as `line:`.
3. What they hold: `node tools/rig/newbody/holds.mjs <who>` (30 s: everything they eat, drink, carry and hold in an emote, and the bomb), then `NEWBODY=1 node tools/hands/fpfits.mjs <who>` (a minute: every gun, first person).
4. What's made ahead out of a whole body, all with `RS_SS=rs_newbody=1 MESHOPT=...`, in this order: `node tools/fives/lods.mjs <who>`, `node tools/fives/crowd.mjs <who>`, `node tools/fives/crowd.mjs --ref <who>` (the pitch, the fence, the ref), `REST=3000 node tools/trolley/riders.mjs <who>` and `node tools/trolley/made.mjs` (the trolley), `node tools/salad/drivers.mjs <who>` and `node tools/salad/cars.mjs <who> <who>2 <who>3 <who>4` (their four cars). `far: 1` goes in their line straight after `lods.mjs`, before the rest: without it they read today's lists for the new body, and come out with a few dozen triangles or stop (Connor's did). If a file comes out bigger than today's, thin it: `TRIS=` for the crowd, `HEAD=` and `REST=` for the driver (Lewis's: 1800 and 1300; Ronnie's: 1650 and 1500). The riders' and drivers' tools keep what came out of the game in `$TMPDIR/trolley-riders-new` and `salad-drivers-new`: delete those when the body changes.
5. `NB_WHO=<who> node run.mjs newbody` (from `tests/`, 15 s): no heavier than today's in any way, the same size to be hit, and everything above made for this very body. It says which step to run again.
6. Look: `view.mjs` (today's left, new right; `LIFT=7` to see the folds in black cloth), `does.mjs` (emotes, food, guns), `skin.py` (their arms' and legs' colour and hair against today's), then the checks below, and the film: `SECS=3 node tools/rig/newbody/film.mjs <who> <folder> <walk|pint|gun|emote|car> <new|old>`, ten runs, and `join`.

One browser at a time (`docs/modes/RULES.md`). After step 1 is run again: 3, 4 and 5 as well (a hold that isn't for these very hands is never used, only fitted on the spot, slower).

## What it does, and why

| | |
|---|---|
| `make.py` | the whole of step 1, and the file itself (today's format: one skin, one picture, one relief, the skeleton in the node's `extras.rig`, with `own: 1`) |
| the stand-in | `../body/inside.py`, `../body/under.py`, `tools/studio/emotes/body.py`: joints, each bone's turn from how they stand to arms out, the hands' joints, limits and fist |
| `load.py` | that, read as lists; each point's shares of the game's 32 bones (`CW`) |
| `thin.py`, `thin.mjs` | 90,000 triangles to 52,000 where nobody'd see: never the head, hair or neck, hands at 12 mm, closer round the joints |
| `sheet.py`, `raster.py` | one 2048 picture: today's head dot for dot, everything else packed round it; the relief of all the triangles that went |
| `creases.py` | today's creases, laid on the new clothes (below) |
| `bones.py` | today's skeleton (names and places as `tools/rig/detail.py`), so the face, springs, tone, paint, prints, holds and emotes read it as they read today's. Who moves what is the body's own, as in its films |

- **Arms out, worked backwards.** The model's made standing, arms 40 degrees out; the game wants arms straight out. Each point is put where the game's own bones bring it back to EXACTLY where it was made (`make.py`, `shaped`). Don't pose it in Blender instead: the shoulders come back wrong.
- **The head's today's**, point for point, with today's bones. So height, eyes, blinking and talking can't change. `make.py` says how many of its points it knew and how far over it was put; if it knows none, the finished model's head isn't today's picture: stop.
- **Joints**: today's for everything but the arms, so hit boxes, speeds, falls and seats don't change. It says so if the new body's hips, knees or ankles are over 12 mm from today's in height: look at how they stand and sit before going on.
- **How the arms hang** (`bind.rest`, `bind.ha`): printed with the line. `rest` is how far out they hang (9 degrees is Lewis's in his film); without it the game holds a broad person's arms out from their sides, which today's bodies need (their clothes are part of them) and these don't. `ha` is on the forearm's own line, not at the drooping fingertips (4 degrees of splay). Compare them walking with their film, at the same point in the step; never touch the walk.
- **The hands come with their joints** (`rig.hands`): no `.hands`, no `.prep`. `js/rig.js` `handsMade`.
- `own`: `js/rig.js` leaves its shares alone (`limbRigid`, `shoulderSkin` put today's right).

## Three faults that were everybody's, and where they're put right

- **Flat clothes.** The dressing tool gave the finished models today's colours and none of today's relief, and cut the cloth smooth: a shirt's relief tilted it 0.7 of a degree where today's has 4.5. Nothing to do with the thinning. `creases.py` stands today's body as the new one stands and gives every dot of the new cloth the crease of the cloth nearest it (120 KB more file, nothing more on the chip). Lewis's T-shirt is near black in his own picture (25 of 255; 3 on the screen) in both bodies, so there it only shows with `LIFT`.
- **A ball at the back of the shoulder with an arm held out.** The game's blending keeps a patch of skin as far from the joint as it was. `bones.py` `behind` gives the patches behind each joint how far to come in (`p.in`), and `js/rig.js` brings them in as the arm comes forward: none with it down or out to the side. What didn't work: binding the back straight to chest and arm (a step across the shoulder, torn under the arm), and fitting each point's four bones to it (crumpled).
- **Paler, smoother skin.** `skin.py` measures it. Not so on Lewis (forearms 182, 125, 104 against 179, 128, 106, the same grain). Ronnie's shins are: 198, 143, 118 against 166, 126, 107, and half the hair. That's in the finished model's own picture: put it right there, or as the picture's baked (`sheet.py`), not in the game.

## Traps

- Two skins close together (an arm up its sleeve) come through each other once they're thinned to a toy's size: `tools/salad/drivers.mjs` takes out what has cloth right over it. Look at the driver close to.

- Glasses, watches, beards and hats are parts of the finished model with their own pictures: `load.py` takes every mesh in it. Somebody in layers (`def.rig.layers`) has those in the new model already.
- Hidden cloth and skin ("lining") shares its outside's place in the picture: `thin.py` `lining`.
- Holds are kept under `<who>_body` (`rag.modelKey`), beside today's. Anything new that looks people up by `modelKey` needs that in mind (`js/bodies.js` `handsKey`).

## Checks (each with `rs_newbody=0`, then `1`; from `tests/`)

`env RS_SS=rs_newbody=1 RIG_WHO=<who> node run.mjs rig.` and the same for `ANATOMY=` anatomy, `JOINTS_WHO=` joints, `WHO=` elbows, `FA_WHO=` forearm, `GRIP_WHO=` grips, `FINGER_WHO=` fingers, `HAND_WHO=` handpose, `WHO=` foodholds, `BB_WHO=` blackbody, `WHO=` idles, `FP_CHARS=` fparms, `FITS_CHARS=` fpfits. On today's bodies, before any of this: grips fails Lewis's celery, fingers five of his holds, rig his falls (3.5% of his skin torn; 1.4% on the new), anatomy Tommy's left hand.
