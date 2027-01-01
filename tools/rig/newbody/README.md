# A new body, into the game

From somebody's finished model (natural body, own clothes on: `tools/rig/body/`) to them in the game, behind `sessionStorage rs_newbody` (`'1'` on, `'0'` off). Anybody without a line in `js/bodies.js` is as they were. Lewis was first (1 January 2027).

## Do this (`W`: a work folder outside the repo, 40 MB; about 10 minutes of machine time, then looking and fitting)

1. `python3 tools/rig/newbody/make.py <who> <their finished .glb> $W` (100 s; 20 s again). Writes `assets/squad/<who>_body.glb` and prints their line. A fourth number: how many triangles (52000).
2. Put the line it prints in `js/bodies.js` `NEW_BODIES`, then `node tools/rig/newbody/line.mjs <who>` and add what that prints to it as `line:`.
3. `node tools/rig/newbody/holds.mjs <who>` (30 s: everything they eat, drink, carry and hold in an emote, and the bomb), then `NEWBODY=1 node tools/hands/fpfits.mjs <who>` (a minute: every gun, first person).
4. Look at them (`RS_SS=rs_newbody=1` in front of any test turns it on), then run the checks below with `rs_newbody=0` and `=1` and compare: several fail on today's bodies too.

One browser at a time (`docs/modes/RULES.md`). Again after step 1: 2 and 3 as well (a hold that isn't for these very hands is never used, only fitted on the spot, slower).

## What it does, and why

| | |
|---|---|
| `make.py` | the whole of step 1, and the file itself (today's format: one skin, one picture, one relief, the skeleton in the node's `extras.rig`, with `own: 1`) |
| the stand-in | `../body/inside.py`, `../body/under.py`, `tools/studio/emotes/body.py`: joints, each bone's turn from how they stand to arms out, the hands' joints, limits and fist |
| `load.py` | that, read as lists; each point's shares of the game's 32 bones (`CW`) |
| `thin.py`, `thin.mjs` | 90,000 triangles to 52,000 where nobody'd see: never the head, hair or neck, hands at 12 mm, closer round the joints |
| `sheet.py`, `raster.py` | one 2048 picture: today's head dot for dot, everything else packed round it; the relief of all the triangles that went |
| `bones.py` | today's skeleton (names and places as `tools/rig/detail.py`), so the face, springs, tone, paint, prints, holds and emotes read it as they read today's. Who moves what is the body's own, as in its films |

- **Arms out, worked backwards.** The model's made standing, arms 40 degrees out; the game wants arms straight out. Each point is put where the game's own bones bring it back to EXACTLY where it was made (`make.py`, `shaped`). Don't pose it in Blender instead: the shoulders come back wrong.
- **The head's today's**, point for point, with today's bones. So height, eyes, blinking and talking can't change. `make.py` says how many of its points it knew and how far over it was put; if it knows none, the finished model's head isn't today's picture: stop.
- **Joints**: today's for everything but the arms, so hit boxes, speeds, falls and seats don't change. It says so if the new body's hips, knees or ankles are over 12 mm from today's in height: look at how they stand and sit before going on.
- **How the arms hang** (`bind.rest`, `bind.ha`): printed with the line. `rest` is how far out they hang (9 degrees is Lewis's in his film); without it the game holds a broad person's arms out from their sides, which today's bodies need (their clothes are part of them) and these don't. `ha` is on the forearm's own line, not at the drooping fingertips (4 degrees of splay). Compare them walking with their film, at the same point in the step; never touch the walk.
- **The hands come with their joints** (`rig.hands`): no `.hands`, no `.prep`. `js/rig.js` `handsMade`.
- `own`: `js/rig.js` leaves its shares alone (`limbRigid`, `shoulderSkin` put today's right).

## Traps

- Glasses, watches, beards and hats are parts of the finished model with their own pictures: `load.py` takes every mesh in it. Somebody in layers (`def.rig.layers`) has those in the new model already.
- Hidden cloth and skin ("lining") shares its outside's place in the picture: `thin.py` `lining`.
- Holds are kept under `<who>_body` (`rag.modelKey`), beside today's. Anything new that looks people up by `modelKey` needs that in mind (`js/bodies.js` `handsKey`).

## Checks (each with `rs_newbody=0`, then `1`; from `tests/`)

`env RS_SS=rs_newbody=1 RIG_WHO=<who> node run.mjs rig.` and the same for `ANATOMY=` anatomy, `JOINTS_WHO=` joints, `WHO=` elbows, `FA_WHO=` forearm, `GRIP_WHO=` grips, `FINGER_WHO=` fingers, `HAND_WHO=` handpose, `WHO=` foodholds, `BB_WHO=` blackbody, `WHO=` idles, `FP_CHARS=` fparms, `FITS_CHARS=` fpfits. `node run.mjs newbody` checks every new body against today's: triangles, MB, height, joints.
