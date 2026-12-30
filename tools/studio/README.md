# The white room (the owner, 30 December 2026)

One person on plain white with nothing and nobody else, the game's own body and walking code, next to a normal person of the same height and laid over them. Tools only: nothing here is loaded by the game.

- `node walk.mjs <folder>`: Tommy walking, filmed from the side, front and back (`N=` pictures at 30 a second, about 3 minutes for 150), and his joints in `bones.json`.
- `node manwalk.mjs <folder> person_walk.json`: the normal person's walk through the same camera. A real person's recorded walk (CMU motion capture 07_01, free to use; `bvh.py` puts it on a body of standard proportions, 1.68 m), one stride, 65 pictures.
- `node stand.mjs <folder>`: standing, front, side and back; `LAYERS=1` for his body without the shirts.
- `pics.py`, `film.py`, `sheet.py`: the sheets and the video (paths in them are this chat's scratch folder: `s1`, `s2`, `w1`, `m1` next to the script).

## His stand and walk, from recorded people (`walk/`)

Nothing here is in the game: the owner decides from the film. Everything is turns and leg lengths, so it fits anybody.

- `walk/tracks.json`: the four movements (stand 8 s, first steps, walk one stride, last steps), in the form `assets/anim/clips.json` has, plus feet, toes, when and where each foot is down, and breathing. The first steps begin on the stand's first picture and end 3 pictures into the stride; the last steps begin half a stride later and end on the stand's first picture.
- The recordings (CMU, free to use, each a T-pose first): 07_01 the walk, 82_08 the stand and the first steps, 16_33 the last steps, from `https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/<016>/<16_33>.bvh`.
- `python3 walk/make.py <recordings> <body.glb, through knees.py first> <out> --hands=<relaxed.json> --limits=<limits.json>`: makes it all again and measures it. `tracks.py` is the movements, `fit.py` puts them on a person (feet that never slide, knees never locked), `clear.py` keeps the arms off the body, `wear.py` turns every bone, `knees.py` mends where the new body's knees bend.
- `python3 walk/everyone.py <recordings> --limits=...`: the same movements on all sixteen people's own lengths.
- `python3 walk/film.py plan ...`, `node walk/stage.mjs <job>` for each job, `film.py cut ...`; `stand.py` for the standing sheet; `measure.py` for before, now and the real person; `thigh.py <out>` for how near each hand comes to the body in every picture (3 minutes), `soles.py <out>` for the shoes on the floor.

## Do the joints bend as a body's do? (`joints.py`, for anybody and any movement)

`node capture.mjs out.json <who>` records it from the game (`SP=` walking speed, `EMOTE=` an emote), then `python3 joints.py out.json`: every joint's lowest and highest angle against `tools/rig/limits.json`, the worst first. It also reads `clips.json` and `tracks.json`. It ends with an error if anything passes `max`.
