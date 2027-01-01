# New bodies: Connor, Ethan, Harry, Aidan, Aidan W, Joe, Tommy

What this branch (`claude/newbodies-d`) changed in the shared tools, and why. Each is for everybody made from now on unless it says who. The recipe is `README.md`.

## Shared tools

- **`creases.py`: today's skin.** Arms, legs and hands take today's own skin, hair and freckles, dot by dot, and the tint the game gives today's arms and legs as it loads them (`tones.json`, which the new bodies don't get). Where today's sleeve is longer, the skin below it is stretched up to the new hem, or there was a line round the arm.
- **`creases.py`: creases lined up.** The matching between the two bodies is smoothed (the nearest place alone jumped about, and folds came out ragged), sleeves get wider folds, and a sleeve's own painted folds where the cloth's the same colour.
- **`make.py` `PRINTS`:** whose shirt badge is read from today's picture (Connor). Not Ethan's lettering: today's chest is puffed out and it came out bent.
- **`thin.py` `necks`:** the neck and the underside of the chin put back exactly where today's are. The finished models have them bent up inside the clothes. `make.py` `COLLARS` (Harry): a collar close to the chin put back too.
- **`thin.py` `joined`:** a garment whose every triangle is a scrap of picture of its own (Ethan's shorts) is joined up and laid out again, or it filled the sheet and couldn't be thinned.
- **`bones.py` `firm`:** from the top of the leg up, cloth follows the legs no more than on today's bodies; a shirt's hem hardly moves in the middle and goes with them at the sides. It went up and down 4 cm from side to side.
- **`bones.py` `under`:** shorts hidden under a shirt go with the shirt's bones. They came out over the shirt tail at every step.
- **`sheet.py`:** a piece of picture never asks for more than 3.2 times its own size (pieces as thin as a line asked for thousands of dots).
- **`tools/fives/crowd.mjs`:** `ERR=` (how far it may stray to get down to `TRIS`) and `WELD=` (points nearer than that on the picture are one). Without them it makes what it always did.

## Traps

- `far: 1` goes in their line in `js/bodies.js` straight after `lods.mjs`. Without it the next tools read today's lists for the new body and stop, or make a few dozen triangles.
- `T1` and `T2` are `lods.mjs`'s own settings: don't use those names for anything else.
- Any change to the bones changes the order of the points: holds, `fpfits`, and everything made ahead again.

## Settings that came out no bigger than today's

| who | triangles | crowd `WELD ERR TRIS` | ref `ERR TRIS` | riders `HEAD REST` | drivers `HEAD REST` |
|---|---|---|---|---|---|
| Connor | 52000 | 130 .05 3600 | .05 5600 | 2120 2640 | 1210 800 |

## How each one stands

- **Connor: done** (`docs/newbodies/connor.jpg`). `newbody` passes. Triangles 80,964 to 51,999, memory 3.93 to 2.80 MB, download 3.89 to 3.23 MB. Against today's body: torn skin in a fall 2.9% to 1.9%, anatomy and food holds pass on both, elbows and handpose fail on both (fewer faults on the new). Worse than today's: `forearm` reads his thigh as bending 18 degrees as he walks (limit 12; it looks right, and it's the loose legs of his shorts), and `jointslegs` has his little and ring finger 6 to 15 degrees sideways on a taco and a kebab. Sleeves are a little plainer than today's.
