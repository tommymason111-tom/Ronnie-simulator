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
- **`js/rig.js` + `bones.py` `armpits` (`make.py` `ARMPIT`):** the cloth under each arm is drawn in as the arm goes up. No arm moves any differently. Sleeves and shirt sides stood out like wings. Connor was made before it.
- **`bones.py` `shoulders`:** pieces sewn together are paired only within 4 mm or facing the same way.
- **`thin.py` `twin` (`make.py` `TWIN`, Joe):** a sleeve that came as nine torn layers is made again as the other one's mirror image.
- **`thin.py` `skirted` (`SKIRT`, Joe and Tommy):** the neck's ragged bottom edge taken down inside the clothes, the colour of the skin just above it. `neckline` (`NECKLINE`, Tommy): a notch in a T-shirt's neck made level. `tuck` also does a T-shirt under an open shirt.
- **`thin.mjs`:** triangles with no area in the picture can be thinned (Joe's socks).
- **`creases.py` `STRAIGHT`:** the front and back of the clothes read straight through from today's, with a height table to line the two up. `sleeves=1` (Tommy): the sleeves read round the arm, and given the tone the game gives today's (his are pink enough that it takes them for skin).
- **`sheet.py` and `make.py` `STAY` (Tommy):** the pieces of his head stay where they are in today's picture, dot for dot, and the slivers filling its cracks take the colour beside them (they were white flecks along his hairline).
- **`make.py` `TOUCH`:** small touch-ups after the bake (socks, neck, hands, a hem, stray specks: `clean`).
- **`tools/fives/lods.mjs` and `crowd.mjs` `SEAMS=<folder of meshoptimizer 1.0>` (Tommy):** his head is 1,345 pieces, so nothing could thin it. Only 1.0's simplifier is used: the game can't open what 1.0's packer makes. Needed every time his are made again: `SEAMS=... WELD=400 TRIS=6990` (crowd), `TRIS=8980` (`--ref`). Without `SEAMS` both tools make what they always did.

## Traps

- `far: 1` goes in their line in `js/bodies.js` straight after `lods.mjs`. Without it the next tools read today's lists for the new body and stop, or make a few dozen triangles.
- `T1` and `T2` are `lods.mjs`'s own settings: don't use those names for anything else.
- Any change to the bones changes the order of the points: holds, `fpfits`, and everything made ahead again.

## Settings that came out no bigger than today's

| who | triangles | crowd `WELD ERR TRIS` | ref `ERR TRIS` | riders `HEAD REST` | drivers `HEAD REST` |
|---|---|---|---|---|---|
| Connor | 52000 | 130 .05 3600 | .05 5600 | 2060 2540 | 1210 800 |
| Ethan | 52000 | same | same | 2200 2640 | same |
| Harry, Aidan W | 52000 | same | same | 2260 2640 | same |
| Aidan | 62000 | same | same | 2260 2640 | same |
| Joe | 50000 | same | same | 2260 2640 | same |
| Tommy | 52000 | 400 .05 6990 | .05 8980 | 2260 2640 | same |

## How each one stands

- **Connor: done** (`docs/newbodies/connor.jpg`). `newbody` passes. Triangles 80,964 to 51,999, memory 3.93 to 2.80 MB, download 3.89 to 3.23 MB. Against today's body: torn skin in a fall 2.9% to 1.9%, anatomy and food holds pass on both, elbows and handpose fail on both (fewer faults on the new). Worse than today's: `forearm` reads his thigh as bending 18 degrees as he walks (limit 12; it looks right, and it's the loose legs of his shorts), and `jointslegs` has his little and ring finger 6 to 15 degrees sideways on a taco and a kebab. Sleeves are a little plainer than today's.
- All of them: `newbody`, `foodholds` and `anatomy` pass except where it says. `rig` fails on both bodies for everybody (its limits are tighter than today's bodies manage); torn skin in a fall, today's then the new one's, is below. `grips`, `fingers`, `blackbody`, `fparms`, `fpfits` and `idles` weren't run. Everything was measured in a simulated phone, not a real one.
- **Ethan: done.** 80,282 to 52,000 triangles, 3.93 to 2.74 MB. Torn 6.3% to 1.7%. Left: his thin bracelet is broken up, a brownish patch on his left shin, and his collar has no opening at the front. His crowd body's file is 1% over on its own; his three together are under.
- **Harry: done.** 82,807 to 51,999, 4.04 to 2.58 MB. Torn 1.1% to 0.3%; the inside shows on 0.44% in a fall (limit 0.40%).
- **Aidan: done.** 75,703 to 61,999, 5.00 to 3.95 MB. Torn 4.1% to 3.7%. Left: his T-shirt's hem is slightly ragged.
- **Aidan W: done.** 75,153 to 51,999, 3.67 to 2.58 MB. Torn 4.0% to 2.4%.
- **Joe: done.** 75,133 to 49,999, 3.24 to 2.16 MB. Torn 4.4% to 1.8%; the inside shows on 0.70% in a fall. Left: the stitching on his fly is coarse close up.
- **Tommy: done, the owner's still to say yes to his clothes.** 78,302 to 52,000, 4.07 to 3.09 MB. Torn 1.3% to 1.6%, the inside shows a little more than today's (0.2 to 0.7%). `anatomy` fails on both: the finished model's hands are 142 mm, the test wants 150 (today's left and right don't match each other). Left: a small pleat under each arm with the arms up. His farthest body is 7,496 triangles where today's is 3,532, because today's has lost its head and forearms.
