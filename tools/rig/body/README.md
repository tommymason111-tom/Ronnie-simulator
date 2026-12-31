# A walking body for somebody new

`person.py` makes one from their entry in `people.py`. Tommy, Ronnie, Chloe, Ian, Lewis, Aidan W, Harry and Oliver are done here. Still to do: aidan, alfie, ben, connor, dylan, ethan, joe, noah. None are in the game yet.

**Rules**
- They're real friends. In every model and picture, working ones too, men wear plain short dark trunks and women a plain high-necked sports vest and cycling shorts. Nothing anatomical. Plain front, side and back views.
- Their own original model (`assets/squad/<who>.glb`, standing as the game stands them) is the only judge of size. Measure bare skin, never loose clothes.
- Head, face, hair and neck never change. Joints stay inside `tools/rig/limits.json`.
- Photos and working files stay out of the repo. A `.pkl` is 80 to 100 MB: write over it, don't keep copies.

## Steps
Below, `R` is `tools/rig/body` and `X` a work folder outside the repo. `MH` holds MakeHuman's plain body (CC0: `base.obj`, `default.mhskel`, `default_weights.mhw`, the average young man's targets, `MH/female` for women's), with the heavier and stronger men's targets in a second folder of the same name plus `2`. `body2/whole.py parent()` names each file. Use the copies in the session's scratch folder (`studio/mh`, `studio/mh2`) if they're still there.

1. **Stand their original up:** `node R/original.mjs X <who>`, `python3 R/checks.py pictures <who> X/pics`, then `python3 R/original.py X <who> X/pics/orig_1.jpg X/pics/orig_0.jpg X/old_<who>.glb`. It prints sizes and joints. Look at the model once: what's bare, what's loose?
2. **Choose the way.** Loose clothes (most of them): copy RONNIE. The body between is an ordinary one of their height and build, with their own head, neck, lower legs, socks and shoes. Close-fitting clothes: copy CHLOE (`fitted.py`), whose size is read through the cloth by height.
3. **Fill in their entry in `people.py`**; each number has its note there. Joints are on the model as made (arms straight out) unless the note says as they stand. Arm `up` + `fore` is the original's whole arm; if the game's elbow joint is hidden under a sleeve, share it about 54 to 46 instead of trusting the joint. `tone` comes from their own hands or arms, near the face.
4. **Shape only, a minute:** `SHAPE=X/_s.pkl python3 R/person.py <who> X MH X/<who>.glb X/relaxed_<who>.json`, then `checks.py look` and `checks.py hung`. Repeat until it's right, then delete `_s.pkl`.
5. **The whole thing, 3 minutes:** the same without `SHAPE=`. Then `python3 R/person_sizes.py <who> X/<who>.pkl X/<who>.glb X/old_<who>.glb X X/<who>_sizes.jpg` and `checks.py close`.

## How broad (the owner, 31 December 2026)
"Keep some broadness in the shoulders, but make it look natural." So: **across the shoulders over the sleeves, about half way between the original's width and what a plain natural body gives** (Lewis: original 65, plain 55, made 60 cm at 76 to 78% of his height, front and back alike). It comes from the frame and the muscle, never from puffed cloth. Two lines in `people_<who>.py`, metres, nothing else to touch:
- `broader=.023`: bone. Each shoulder joint that much further out; chest and back spread to carry it. Arm length, hands, neck, waist and hips stay as they were. 1.5 to 2 cm for most (`person.py broader()`).
- `fuller=(.010, .008, .008)`: muscle. The caps of the shoulders out, the upper back out, the line from neck to shoulder up. No joint moves (`person.py fuller()`).

Build plain first and measure it dressed, then set these: each side gets `broader` plus about the first `fuller`. In their `wears_<who>.py` move `armhole`'s first number out by `broader` too, or the sleeve seam sits on the chest. A close top then needs its sides wider under the arms as well, or a gap shows between sleeve and ribs (`trousered.py`: `sides=(.014, 1.18, 1.36)`, 1.4 cm wider at the armpit running out to nothing near the waist). Then check `hung` (whole arm unchanged), the armpit, the T-shirt's back and the arm swing. If it reads as padded or as a bodybuilder, take `fuller` down before `broader`.

Tommy was already as wide as his original but sloped: his are squarer rather than broad (`tommy.py SQUARER`: joints 1.1 cm out, 2.7 cm more in all, nothing below the armpits). His overshirt's seams go out with them (`loose.py WIDER`). `PLAIN=1` before `tommy.py`, `WIDER=0` before `dress.py`: him as he was first approved.

## Fingers and skin (the owner, 31 December 2026)
- **Fingers by height:** the middle finger, knuckle to tip, is 5.1% of their height, the palm 5.5% at most. Before building, set `palm` and `long` with `fingers.by_height(height, hand, palm, long)`; on a finished model, `python3 fingers.py in.glb out.glb` (Tommy: `.047 .046`), before the walk is made. It takes the length out of the middle of each bone, so nails and knuckles stay whole (a rebuild from the numbers has the same lengths, its nails a little shorter), checks that nothing above the wrist has changed and that the two hands still match. `fingers.py measure *.glb` says how long everybody's are. Look at the LEFT hand too: files made with it before 21:00 on 31 December 2026 have a crack across the left knuckles if their palm was shortened.
- **One tone, the face's:** the face is the original's own picture, never tinted. Arms, legs and neck are toned to its cheeks, not to a photo or to pale hands.

## What has to be true
| Check | Limit |
|---|---|
| `checks.py hung`: whole arm; fingertips | the original's within 0.2 cm; within 1.5 cm |
| shoulder joint from the middle | the original's within 1 cm (see How broad; Ronnie, made before that rule: 20.2 for 22.1) |
| `person_sizes.py`: height, bare forearm, calf, neck | within 1 cm |
| `clearance.py X/<who>.pkl rest fist` | no fingers inside each other at rest |
| the build's last line | `open edges 0`, about 100,000 to 125,000 triangles |
| `checks.py bend` (mid-stride) | no tears or dents |
| women: `fitted.py plain()` | stops the build by itself if the vest isn't plain |
| skin, `checks.py close` | one tone face to hands to legs, no grey, no lines at the joins |

If you touch shared code (`bake.py`, `handskin.py`, `tommy.py`, `fitted.py`, `whole.py`), run Ronnie again: his `.png` must come out the same file (`md5sum`). It did on 31 December 2026.

## What goes wrong
- **Arms too long or short:** judged by the elbow joint or by a held-out arm. Only `hung` compares like with like.
- **Pale neck or dark ankles:** the new body starts out white and the inside of a shoe is dark, and both run into the skin beside them. Give those places their tone before painting (`legs`, or `gentle`'s `shoe`).
- **Blotchy or hairy skin:** the fine grain is a man's calf, hairs and all. Somebody smoother needs a `gentle` entry (Chloe: a third of the mottling, no grain, no moles, softer veins).
- **Fuzzy tattoos:** read them smoothly, give the lines a clean edge, and paint the arms at twice the sharpness (`ink`, `gentle`'s `arms`).
- **Lumps after smoothing:** the made body's points are crowded in places. Smooth by area (`fitted.pressed()`), not point by point.
- **Frayed vest edges:** lift the shoulders first, then cut the armholes and neck.
- **Shoe cut in the wrong place:** find its edge by looking in from outside all round (`fitted.shoe()`), not by colour.
- **A limb bone counted as the head:** names like `thigh_l_01_02`; add the pattern to `original.py home()`.
- **Bad numbers from an original:** use the standing one (`old_<who>.glb`), not `<who>_rig.glb`.
