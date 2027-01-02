# Posing a character exactly like a photo

Works out the camera from the photo, fits every joint, puts the clothes' edges where the photo has them and draws it. **Never commit the photo, a crop of it or an overlay of it.** `PHOTO=<the photo>`, `WORK=<the folder that holds the worktrees and the MakeHuman arm (CC0)>`.

- `fit.py <body.glb> <out.json> <upper arm m> <forearm m> <hand size>`: the pose (about 25 s). What it aims for is in `targets.json`; the answer for Tommy is `pose.json`.
- `still.py <body.glb> <pose.json> <out.png> [samples] [size] [photo | degrees]`: the picture (about 15 s), from the photo's camera or from any side. Also writes `<out>_white.png`.
- `HAND=1 still.py ...` draws only his hand and the cup, close up, next to the photo's (12 s); `HAND=2` adds it from above, from the fingertips, and the other hand. `fingers.py <pose.json>`: every finger's bend, depth and how far off the photo it is. `fit.py ... <pose to start from>` fits only the left arm and hand again (5 s).
- `zoom.py <out.png> <sheet.jpg> x0 y0 x1 y1 ...`: photo, model, the model's edge on the photo, half and half. `tone.py <out_white.png>`: the colours side by side. `sheet_pose.py`: the sheet for the owner.
- `arm.py`: forearms and hands with real knuckles and nails. `adjust.py`: the woven check, thinner calves, skin colour. `hang.py`: the clothes. `cup.py`, `draw3.py`: the drink, lights and materials.

Clothes are shaped for this one pose and seen best from the front: they aren't the game's clothes.
