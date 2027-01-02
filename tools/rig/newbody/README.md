# A new body, into the game

From somebody's finished model (natural body, own clothes on: `tools/rig/body/`) to them in the game, behind `sessionStorage rs_newbody` (`'1'` on, `'0'` off). Anybody without a line in `js/bodies.js` is as they were. Lewis was first (1 January 2027).

## Do this (`W`: a work folder outside the repo, 40 MB; about 15 minutes of machine time, then looking and fitting)

Needs python's numpy, scipy, pillow and opencv, and `MESHOPT=<a folder with meshoptimizer 0.22 in it>` for step 4. `RS_SS=rs_newbody=1` in front of any tool or test turns the new bodies on in it.

1. `python3 tools/rig/newbody/make.py <who> <their finished .glb> $W` (a minute; 3 s again if only the bones' code changed). Writes `assets/squad/<who>_body.glb` and prints their line. A fourth number: how many triangles (52000; more if theirs today has more, never over it: Ian's has 77,916, his new one 62000). Somebody new to `tidy.py` needs a line in its `PEOPLE` first (below).
2. Put the line it prints in `js/bodies.js` `NEW_BODIES`, then `node tools/rig/newbody/line.mjs <who>` and add what that prints to it as `line:`.
3. What they hold: `node tools/rig/newbody/holds.mjs <who>` (30 s: everything they eat, drink, carry and hold in an emote, and the bomb), then `NEWBODY=1 node tools/hands/fpfits.mjs <who>` (a minute: every gun, first person).
4. What's made ahead out of a whole body, all with `RS_SS=rs_newbody=1 MESHOPT=...`, in this order: `node tools/fives/lods.mjs <who>`, then `far: 1` in their line (the next ones read that file by it: without it the crowd's 200 triangles and the trolley stops), `node tools/fives/crowd.mjs <who>`, `node tools/fives/crowd.mjs --ref <who>` (the pitch, the fence, the ref), `REST=3000 node tools/trolley/riders.mjs <who>` and `node tools/trolley/made.mjs` (the trolley), and them at the wheel in ROCKET LEAGUE, one file for all their cars (since 2.31.548): `RAW=<folder> node tools/salad/men_raw.mjs <who>`, `RAW=<folder> node tools/salad/men.mjs <who>`, `python3 tools/salad/marks.py`, `node tools/salad/menupics.mjs` (Oliver's bike and walk: `people.mjs oliver bike`, `people.mjs oliver walk`, then `cars.mjs oliver6 oliver7`). If a file comes out bigger than today's, thin it: `TRIS=` for the crowd, `HEAD=` and `REST=` for the driver (Lewis's: 1800 and 1300; Ronnie's: 1650 and 1500; Ian's: 1540 and 1060). The riders' and drivers' tools keep what came out of the game in `$TMPDIR/trolley-riders-new` and `salad-drivers-new`: delete those when the body changes.
5. `NB_WHO=<who> node run.mjs newbody` (from `tests/`, 15 s): no heavier than today's in any way, the same size to be hit, and everything above made for this very body. It says which step to run again.
6. Look: `view.mjs` (today's left, new right; `LIFT=7` to see the folds in black cloth), `does.mjs` (emotes, food, guns), `skin.py` (their arms' and legs' colour and hair against today's), then the checks below, and the film: `SECS=3 node tools/rig/newbody/film.mjs <who> <folder> <walk|pint|gun|emote|car> <new|old>`, ten runs, and `join`.

One browser at a time (`docs/modes/RULES.md`). After step 1 is run again: 3, 4 and 5 as well (a hold that isn't for these very hands is never used, only fitted on the spot, slower).

**Two ways of carrying the clothes over** (joined 1 January 2027, both kept): `make.py` and the files beside it made Lewis, Ronnie, Chloe, Alfie, Ben, Dylan, Connor, Ethan, Harry, Aidan, Aidan W, Joe and Tommy (`NOTES-b.md`, `NOTES-d.md`); the same files in `carried/`, with `carry.py` and `tidy.py`, made Ian, Oliver and Noah. `make.py <who>` picks the right one. A change to `bones.py`, `sheet.py` or `thin.py` in one isn't in the other. What's said below of `carry.py` and `tidy.py` is `carried/`.

## What it does, and why

| | |
|---|---|
| `make.py` | the whole of step 1, and the file itself (today's format: one skin, one picture, one relief, the skeleton in the node's `extras.rig`, with `own: 1`) |
| the stand-in | `../body/inside.py`, `../body/under.py`, `tools/studio/emotes/body.py`: joints, each bone's turn from how they stand to arms out, the hands' joints, limits and fist |
| `load.py` | that, read as lists; each point's shares of the game's 32 bones (`CW`) |
| `thin.py`, `thin.mjs` | 90,000 triangles to 52,000 where nobody'd see: never the head, hair or neck, hands at 12 mm, closer round the joints |
| `sheet.py`, `raster.py` | one 2048 picture: today's head dot for dot, everything else packed round it; the relief of all the triangles that went |
| `carry.py` | which dot of today's clothes each dot of the new ones is: `shape` (the body of a top, whose points are today's own: put back in today's folds), `moves` (new sleeves and trousers laid over today's as one smooth sheet), `taken` (each new dot's place in today's picture) |
| `tidy.py` | the finished model's own small faults, put right one by one before it's thinned (below), and `PEOPLE`: what's each person's own |
| `creases.py` | today's colours and creases, laid on the new clothes dot for dot by `carry.py` (below) |
| `clear.py` | thin dark lines taken off somebody's skin in the finished file's picture (Chloe's forearm); once more after step 1 |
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
- **Paler, smoother skin.** `skin.py` measures it: Ronnie's shins were 198, 143, 118 against 166, 126, 107 with half the hair. Put right as the picture's made: `carry.py` `skin` carries today's own skin over, dot for dot: everybody's throat (a beard comes down on to it, and it was blotchy), and the shins and forearms of anybody in shorts (`PEOPLE` `tone`: what the game tints today's arms by, from `view.mjs <who> <out> nums`; a new body isn't tinted, so it goes in the picture). Lewis and Ronnie were made before this: made again, they'd get it.

- **Details of the clothes lost** (every finished model so far): shoulder seams and sleeve creases gone or ragged, cord ends smeared, hems in points. The dressing tool repainted whatever it cut. `carry.py` brings each of them back from today's picture, so don't paint anything by hand: if a detail's missing, find out why its dots weren't reached (stretched triangles with no picture of their own: `tidy.resewn`; the wrong layer: `moves`' exclusions).
- **Their ends and edges** (`tidy.py`): `feet` (8000 triangles of bare foot inside the shoes), `bits` (cord ends the dressing lost, taken whole from today's body), `flaps` (the shirt's hem was double, a millimetre apart, and the inside came through in scraps), `hems` (evened), `onto_shoes` (long trousers were cut a finger above the shoe and belled, so the ankle showed), `armholes`, `turned_in`, `resewn`, `veil` (skin under long clothes: 5 mm in, and the cloth's colour).
- **Clothes that weren't where today's are** (`carry.py`): `shorts` (Noah's stood out a tenth wider than today's at the bottom), `hem` (his T-shirt was pulled 2 cm down and had lost its stitching: today's hem, where today's is), `tucked` (the top of the shorts came through the shirt at the back). Sunglasses hung on a shirt are on cloth copied from somewhere else, so nothing near them is moved (`shape`).

## Somebody new in `tidy.py` `PEOPLE`

`long`: long trousers and sleeves. `no`: a test for colours that are NOT their trousers' (the shoe, skin, the cord, today's torn cloth between the legs), so a dot that lands on one takes the cloth's round it; leave it out and today's torn inner thighs are painted on the new ones. `bits`: a box round anything small and loose today's has and theirs lost. `top`: the same for a shirt (torn bits at a white T-shirt's collar and sleeves). Somebody in shorts needs only `no`, `top` and `tone`.

## Traps

- **Sleeves are a piece of their own in the finished model**, and everything here tells pieces apart: the seam came open as the arm went forward (a slit at full size, a hole in the car). `bones.kin` and `thin.py` now count them as one garment, and `tidy.together` puts the two edges in the very same place. Look at the driver from the side.
- **Places in today's picture that two bits of him share.** A few slivers between today's legs have half the picture stretched across them: they took Oliver's whole right sleeve for their own, and it came out in patches. `creases.today` leaves them out (six times finer than the rest, and below his collar). If a patch of cloth comes out as some other cloth, look there first.
- One sliver of a triangle with a huge stretch of picture starved its whole piece of dots (half a lens was one flat colour): `sheet.layout` caps each triangle's say.
- Never more bones than today's: `make.py` spaces them out till it's so, a few seconds each time.
- Pieces at the picture's very edge weren't drawn whole when it was packed, so two could share a place (a pink sliver at an ankle): `sheet.pack`, put right.
- Look with `LIFT=1.8` and close (`view.mjs` `ankles`, `hem`, `hemside`, `inthighwalk`, `chest0`, `belt`, `backclose`, `upclose`): every one of these faults was missed at full height.

- Two skins close together (an arm up its sleeve) come through each other once they're thinned to a toy's size: `tools/salad/drivers.mjs` takes out what has cloth right over it. Look at the driver close to.
- **Arms straight up and sat down are looks of their own** (`view.mjs` `over`, `overback`, `sit`, `sitback`, `sitside`; `pull.mjs <who> <emote>` says which points stand out and what moves them). Noah's wide sleeves hung twice as far under his arms as today's, unseen with them down, and stood out in two wings as he dived: `sleeve=` (how far below his arm's line) in `tidy.PEOPLE`, `bones.sleeves`.

- Glasses, watches, beards and hats are parts of the finished model with their own pictures: `load.py` takes every mesh in it. Somebody in layers (`def.rig.layers`) has those in the new model already.
- Hidden cloth and skin ("lining") shares its outside's place in the picture: `thin.py` `lining`.
- Holds are kept under `<who>_body` (`rag.modelKey`), beside today's. Anything new that looks people up by `modelKey` needs that in mind (`js/bodies.js` `handsKey`).

## Everybody at once

- `node reel.mjs <who> <folder>`: ten seconds of one of them in Lewis's garden (in with a pint, a sip, an emote of their own, a wave); `AT=1,3,6` only those moments on a sheet; `node reel.mjs join <folder> <out.mp4> a,b,c,d` puts four together (`docs/newbodies/film_1.mp4` to `film_4.mp4`). Film them here, three at a time (4 minutes each): what a GitHub job keeps can't be fetched from a cloud chat (`checkall.py --fetch` is refused).
- `node row.mjs <out.jpg>`: all sixteen in one picture (`docs/newbodies/all.jpg`), plain daylight; `ONLY=a,b SIDES=<folder> node row.mjs x grid 1` a sheet each: round them, sat, arms up.
- `check.sh <who> [tests]`: the checks below on one person, what fails run again on today's body. `checkall.py` makes it a GitHub job a person, and reads how they're doing (its first lines say how).
- `filmall.sh <who>`: the whole film, a GitHub job a person. NOT until the arms are finished.
- On a finished body, without making it again: `under.py` (cloth drawn in under raised arms), `sew.py` (a shirt's armholes sewn up, gaps that touch at a point too; `--try` counts, Joe's last ones wanted `--wide=.02`), `stripe.py` (Dylan's calf; again after every `make.py dylan`), and for EVERYBODY, in this order: `edges.py` (ragged ends evened out), `lit.py` (cloth lit the wrong way under the arms, rings facing in), `grain.py` (speckles on plain patches). `collar.py` is Ethan's. After any of them: `BODY=1 node tools/portraits.mjs <who>`, `RS_SS=rs_newbody=1 node tools/fives/lods.mjs <who>`, `python3 tools/stamp.py`, the `newbody` test.
- What's still wrong: `docs/newbodies/LEFT.md`.

## Checks (each with `rs_newbody=0`, then `1`; from `tests/`)

`env RS_SS=rs_newbody=1 RIG_WHO=<who> node run.mjs rig.` and the same for `ANATOMY=` anatomy, `JOINTS_WHO=` joints, `WHO=` elbows, `FA_WHO=` forearm, `GRIP_WHO=` grips, `FINGER_WHO=` fingers, `HAND_WHO=` handpose, `WHO=` foodholds, `BB_WHO=` blackbody, `WHO=` idles, `FP_CHARS=` fparms, `FITS_CHARS=` fpfits. On today's bodies, before any of this: grips fails Lewis's celery, fingers five of his holds, rig his falls (3.5% of his skin torn; 1.4% on the new), anatomy Tommy's left hand.
- **A finished body, mended in place:** `hems.py <who>` (a shirt's bottom that swings with a leg), `inside.py <who>` (the insides of sleeves and shorts dark, as today's; it adds a few hundred points, so `holds.mjs <who>` after it), `flap.mjs <who,...>` (measures where the cloth moves differently from today's as they walk: a minute for five people). Then `tools/fives/lods.mjs`, `stamp.py`, the `newbody` test.
- `lift.py <who|all> [--only=up|in]`: raised and reaching arms: the shoulder kept to a straight line from ribs to sleeve (numbers in the rig only). `--only=none` just writes the numbers shorter. From a body it's done already it goes a little further each time: start from the one in git.
- `neck.py <who>`: a neck that looks too long (the owner, of Joe): shoulders, collarbones and arms up together (`NECK`: Joe 26 mm), his head where it was. Once only, from the one in git; then `bind`'s four heights in `js/bodies.js` up by the same, and steps 3, 4, 5 and the portraits again. `make.py` run again for him needs it run after. His base body gets the same from `tools/rig/plain/neck.py` (`claude/bodies-plain`).
- Stripes and bright scraps on the cloth under a raised arm: `python3 tools/rig/newbody/even.py <who>` (its creases laid flat there; last of all, once; then `portraits.mjs` with `BODY=1`, `stamp.py`). Done on everybody in a T-shirt or shirt; Ben's, Harry's, Aidan's, Joe's and Oliver's coats didn't want it.
- Arms up, the owner's choice: `node tools/rig/newbody/raised.mjs <folder> <who>` (both bodies as the game draws them, arms up four ways), then `python3 tools/rig/newbody/raised.py <who> <folder>` (the new shirt drawn onto today's raised shape). From a body `lift.py` has smoothed: from a folded one it stays folded. If the `newbody` test says the file's too big, drop the smallest `up` and `in` in its rig.
