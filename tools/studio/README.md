# The white room (the owner, 30 December 2026)

One person on plain white with nothing and nobody else, the game's own body and walking code, next to a normal person of the same height and laid over them. Tools only: nothing here is loaded by the game.

- `node walk.mjs <folder>`: Tommy walking, filmed from the side, front and back (`N=` pictures at 30 a second, about 3 minutes for 150), and his joints in `bones.json`.
- `node manwalk.mjs <folder> person_walk.json`: the normal person's walk through the same camera. A real person's recorded walk (CMU motion capture 07_01, free to use; `bvh.py` puts it on a body of standard proportions, 1.68 m), one stride, 65 pictures.
- `node stand.mjs <folder>`: standing, front, side and back; `LAYERS=1` for his body without the shirts.
- `pics.py`, `film.py`, `sheet.py`: the sheets and the video (paths in them are this chat's scratch folder: `s1`, `s2`, `w1`, `m1` next to the script).
