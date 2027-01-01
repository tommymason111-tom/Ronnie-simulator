# Fingers: how far each one bends, and the film of it
The owner, 31 December 2026: "show me all fingers bending and their bend limits too, they shouldn't cross over weirdly or go into eachother".
- `go.sh` runs it all for one body (needs `tools/rig/body/` with that body's hands, and `studio/bodywork/<name>.pkl` in WORK).
- `solve.py`: bends each finger until it touches the palm or the thumb's pad, then all four into a fist with none inside another. Inside or outside is worked out exactly (how much of the sky round a point the other finger covers); by the nearest skin's direction gives false alarms in creases.
- `thumb.py`: the thumb laid along the fist, inside `tools/rig/limits.json`. `film.py`: the poses, every picture measured. `make.py`: the pictures with the angles under them.
- `handsize.py`, `arms.py`: hand and arm sizes next to the original's. `shot.py`, `cmp.py`: the original's outline in green over a new body.
- Tommy: nothing goes in by more than 1.0 mm in any of 390 pictures. He stops at knuckle 68 to 81, middle 98, end 54 degrees.
