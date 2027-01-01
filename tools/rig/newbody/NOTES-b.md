# New bodies: notes from the second helper (Ronnie, Chloe, Alfie, Ben, Dylan)

Branch `claude/newbodies-b`, started from `claude/newbodies` (Lewis, and the method). Everything is behind `sessionStorage rs_newbody = '1'`.
Files: `make.py` makes a body, `holds.mjs` what it holds, `NEWBODY=1 tools/hands/fpfits.mjs` the guns in first person.

## One person, start to finish

Python needs numpy, scipy, pillow, opencv. `MESHOPT=` is a folder with meshoptimizer 0.22 in it. `RS_SS=rs_newbody=1` turns the new bodies on for any tool or test.

1. `python tools/rig/newbody/make.py <who> <finished model.glb> <work folder>` (40 s the first time, 3 s after a change to the bones only). Put the line it prints in `js/bodies.js`.
2. The arms' `line`: `node tools/rig/newbody/line.mjs <who>` (needs a `python3` with numpy).
3. `node tools/rig/newbody/holds.mjs <who>` (30 s), `NEWBODY=1 node tools/hands/fpfits.mjs <who>` (30 s). Again whenever the hands change.
4. Everything made ahead out of a whole body, with `RS_SS=rs_newbody=1 MESHOPT=...` (the new ones are written beside today's as `<who>_body.*`), in this order:
   - `node tools/fives/lods.mjs <who>`, `TRIS=5300 node tools/fives/crowd.mjs <who>`, `TRIS=6900 node tools/fives/crowd.mjs --ref <who>` (Ronnie 4850 and 6540, to be no bigger than today's) (across the football pitch, behind the fence, the ref)
   - `REST=3000 node tools/trolley/riders.mjs <who>` (Ronnie `HEAD=2400 REST=2500`; Chloe `HEAD=3400 REST=3000`: fewer, and the teeth had a gap), `node tools/trolley/made.mjs`
   - `HEAD=1400 REST=1020 node tools/salad/drivers.mjs <who>` (Ronnie's), `node tools/salad/cars.mjs <who> <who>2 <who>3 <who>4`
     Chloe: `LOW=1.4726 HEAD=1820 REST=1290` (LOW: where today's head ends; without it the neck took the face's triangles and the inside of a smile came out as a moustache). Look at the face in the car close up: `STILL=x.jpg film.mjs <who> <dir> car new`
   - then `far: 1` in their line in `js/bodies.js`. Without it the game uses today's (no harm, but the old body is in the trolley and the car, and the full body is drawn across the pitch).
   - The trolley and driver tools keep what came out of the game in `trolley-riders-new` and `salad-drivers-new` in the temp folder (`TMPDIR`, or `/tmp`): delete theirs after the body changes.
5. Look: `view.mjs` (today's left, new right), `does.mjs` (emotes, food, guns: today's above new; `CLOSE=1` for hands), `film.mjs` (the film).

## Changes to take back to Lewis's branch

Each is a commit of its own. Lewis's body was made before them and shows the first four faults.

Already in Lewis's branch: shoulders, wrists, elbows, no tint, cloth between the legs of shorts, creases, the back of the shoulder, the stock, the `newbody` test (all merged into this one, and Ronnie and Chloe made with them). Not yet:

- **Fingers** (`bones.py fists`): shut round a glass, up to 2.7% of the hand's skin folded inside out (`tests/fingers`, nine faults; now none, and today's Ronnie fails it too).
- **Elbows keep twelve turns** (`bones.py rig`): four is enough for Lewis, not for Ronnie.
- **The picture read from the full model** (`sheet.py onto`): each dot from the nearest place on the skin before it was thinned. Through the thinned triangles the stitching on Chloe's jeans was a zigzag.
- **A fair share of dots** (`sheet.py usual`): a few crumpled triangles left half the front of Chloe's jeans with a third of everybody else's sharpness.
- **Hems, cuffs, waistbands** (`thin.py matters`, `tuck`): thinned less, and a waistband kept inside a shirt.
- **No more bones than today's** (`make.py`): spaced wider till it's so. Chloe's came out 921 to today's 840.
- **Picture size** (`sheet.py`, `make.py`): the new picture is the size of that person's own today (Lewis 2048x2048, Ronnie and Chloe 2048x1024), not always 2048x2048.
- **Faster picture layout** (`sheet.py`, same result).

- **The caps inside sleeves and shoes** (`sheet.py`): a piece that's one dot of the old picture had no room in the new one and came out black (199 and 3,982 triangles of Chloe's; now 0 and 1).
- **A thigh's firmness shared by both legs** (`bones.py firm`): one after the other, the left took all the skin between them. Ronnie's thigh bent 15.5 degrees running (`tests/forearm` allows 12), now 10.9.
- **A part modelled inside out is turned round** (`load.py`): Chloe's wristband was lit from behind.
- **The face in the cars** (`tools/salad/drivers.mjs` `LOW=`): see above.

From here on with `claude/newbodies-d` merged in (today's skin, sleeve folds, necks: its notes are `NOTES-d.md`):

- **The front of shorts and trousers** (`creases.py paint`): read from today's picture, hips down. The finished models had a plain square there. `make.py FLY`: whose is read right across the middle as well, and how dark and how light it may be (Ben's fly and pockets, Dylan's seam). Everybody else's middle is kept plain with one seam drawn, as today's is dark inside there. Ronnie's today has no string showing under his shirt, so there's none.
- **A hem that isn't today's** (`make.py HEM`): `hem` draws a short shirt up to today's line and puts a plain strip of waist under it (Chloe; never more showing than today, checked standing, walking and from behind), `straight` puts a ragged T-shirt edge on today's line (Ben).
- **How far today's sleeve comes down, a slice round the arm at a time** (`creases.py put`): with one length for the whole arm, Chloe's tattoo was stretched.
- **`tones.mjs <who>`**: what the game multiplies today's arms and legs by, into `tones.json`. Once a person, before `make.py`. Without it Alfie's arms came out yellow. It gives Ronnie's numbers as they were in the file.

- **Alfie's hem** (`HEM` `level`): his shirt's front hung 2.5 cm lower than today's, and THE BACK PIECE paints bare skin down to today's hem, so a red strip was left. Only ever raised, and not at the back (it broke up the yellow stitching).
- **Bare skin in emotes** (`js/bodies.js skin:`, `js/rig.js`, `skin.mjs`): emotes read it off the hands' picture, and the new ones have the game's tint in theirs already: Alfie's back came out pinker than today's. Today's colour is on my five's lines. **Lewis, Harry, Connor, Aidan, Ethan, Aidan W need theirs: `node tools/rig/newbody/skin.mjs` prints them** (0 is today's).
- **Ben** (`EASED`): the folds tucked behind his arms let out (`thin.py eased`), and his forearms lined up with today's by themselves (`creases.py cuffs`), or the jacket's cuff was painted over his tattoo.
- **Cuts along the armholes** (`thin.py stitched`, `STITCHED`): the finished models' sleeves touch the shirt but aren't joined to it in places (Ben's: up to 40 cm of it), and an arm reaching forward, as at a wheel, opened them. Sewn up at the end of make.py, a few dozen triangles. Only cuts shut at rest; a short sleeve's end is left open. **Worth trying on everybody else's: add them to `STITCHED`.**
- **The white stripe up Dylan's calf** (`creases.py`, legs): a fault in today's picture that came out twice as wide on the new one. Anything as white as paper on a bare leg is left out now. Today's body still has it. Only Dylan's been remade with this.
- **Low in the middle of Dylan's shorts** (`creases.py paint`, trousers with a `FLY` and bare legs): kept plain, and shaded as the cloth either side, or it was a pale round patch.
- **Ben's line** (`js/bodies.js line`): the first number's 0, not the 9.4 `line.mjs` measures. With 9.4 his shoulders turned 31 degrees too far on a sun lounger and a pint or gun sat 1.7 cm out; with 0 none of his 27 moves is past a limit and it's 0.2 cm. Don't do the same for others without `JOINTS_WHO=<who> node run.mjs joints.`: on Dylan anything but his measured line is worse.
- **Chloe's hem** (`thin.py` `hemline`): thinned to a point every fourteen degrees it had a tooth out of the middle of her back. Kept close now, both sides of it.
- **The shoulder test** (`tests/shoulders.test.mjs`) judges a new body by its own approved model: its shoulder joint stays where the model has it instead of falling as the arm comes down, and the skin behind it need only go 0.2 of the way with an arm brought across (today's 0.45), as it's cut round there: looked at with `view.mjs chloe <out> across,acrossside`, no corner. Only Chloe has ever been in that test.
- **The pictures** (`DAY=1 node tools/rig/newbody/view.mjs <who> <out> dayfront,dayside,dayback,daysat`): plain white daylight, nobody else about. It shows far more than the pub does: look at everybody in it.
- **Tried and taken out: a dark lining in the shorts.** Sat down, the inside of the legs is as light as the outside (today's is dark). Nothing's see-through: the cloth shows both sides. A second, dark layer left black slivers round the hem, however it was cut, for 1,000 to 3,000 triangles.
- **The kept layout** (`make.py` `key`): goes by the shape as well, or a change to a hem used the old one and came out scrambled, or stopped with an IndexError.
- **The arms' check** (`tests/newbody`): Aidan W's version, at 62 mm (Chloe's upper arm is 61 shorter than today's, her forearm 39 longer).

How they stand never changes with any of the bone changes: the shape arms out is worked back from the finished model (`bones.py shaped`).

## What was used for the far-off files (none bigger than today's)

| | lods | crowd | ref | riders | drivers |
|-|-|-|-|-|-|
| Ronnie | | WELD=130 4800 | 6480 | 2400/2500 | 1400/970 |
| Chloe | T1=22850 T2=6900 | 5300 | 6900 | 3400/3000 | LOW=1.4726 1790/1180 |
| Alfie | T1=22000 T2=5800 | WELD=130 4900 | 6500 | 2400/2500 | 1400/1020 |
| Ben | | 6455 | 7000 | 2400/2500 | 1400/1020 |
| Dylan | T1=21750 T2=5800 | WELD=130 4500 | 6000 | 2350/2300 | 1400/1020 |

(TRIS for crowd and ref, HEAD/REST for riders and drivers.) The numbers in step 4 above are the older ones.

## Where each one is (1 Jan)

Same as today or better on all five: fingers, foodholds, grips, anatomy, fpfits, blackbody (lost), rigdetail, emotesb, getup. Not right yet:
- **rig**: more of the inside of the clothes shows than today's in a hard fall (Alfie 1.9%, Ben 2.3, Ronnie 1.3, Dylan 0.9; today's 0.2 to 1.0; all but Ben's measured before the armholes were sewn.
- **elbows**: one small triangle by Alfie's and Dylan's right elbow stretches 5.0 and 4.3 times (4 allowed). Not to be seen.
- **forearm**: Alfie's upper arms' skin is 13 to 15% off its length as he moves, Dylan's 13% running. Today's Alfie fails it another way.
- **joints**: Dylan's left forearm rolls 8 degrees too far for half a second reloading the rifle.
- **floppy**: each falls just as today's does, the same failures to the same figure.
- Scraps of cloth show under Ben's arm when it's brought right across him. The edge of his T-shirt is a little patchy.
- Ben's sleeves are smoother than today's. Faint specks on the front of Dylan's shorts.
- The films with a drink, a bite, a throw or a gun being drawn wait for claude/sip.

## Traps

- "NOT TODAY'S NOW, head 30 mm..." from `make.py` is a note, not a fault: the game keeps today's joints for those, so height, eyes and hit boxes don't move.
- `tests/run.mjs rig` also runs `rigdetail` and `rigview` (it matches the start of the name), and goes over 90 s. So do `blackbody` and `getup` whole: `BB=date|who|lost|net`, `PLACES=pub`.
- `everybody.mjs geo` overwrites its own file: use `clips`.
- Pictures that show today's body and aren't remade: `assets/portraits`, `assets/home`, `assets/ink`, and the 2nd to 4th cars' menu pictures (`pics.bin`; the driver is a few dots across). They want doing once, for everyone, when the bodies go live.
- A hand that looks turned in first person probably isn't: `RS.fpArms.body.arm.R` has its roll (`tw`) and wrist (`wa`). Compare those with today's.
- `tests/fparms` whole goes over 90 s with either body; so does `quickmem QM=players FAKES=2,20` (use `FAKES=2`).
- `tests/shoulders` fails for the new Chloe on two lines and needs a decision when the bodies go live: it asks for the girdle today's body needs (`girdle: 18`), which the new one doesn't have, and for the skin 8 cm behind the joint to follow the arm, which was a corner in today's shirt. From behind with the arms forward there's no corner.
- The arms hang closer to the sides than today's (the `rest` in their line, as in the finished models), so an emote's first and last moments differ there: up to 21 cm at Ronnie's hand. In the middle the hands are 3 to 7 cm from today's (narrower shoulders, an arm its own length). Legs, body and head are the same to the millimetre, in all sixteen checked.
- Ronnie's fall shows 1.2% "inside" in `tests/rig` (limit .4, today's fails too): it's the real inside of a shorts' leg round a bent knee, nothing wrong.
- `tests/shoulders` only ever looks at Chloe.
- `tests/arms` only ever looks at Lewis. For anyone else, a copy of it with `char: 'lewis'` and `c: 'lewis'` changed.
- `tests/idles` fails its five `real:` lines on a slow machine with either body.
- After any change to a body's bones, run `lods.mjs` again: the points come out in another order.
- Kill a film before running tests: the tests time out, and the film's pieces come out cut short.
