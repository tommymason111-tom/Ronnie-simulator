# RACE A MATE: how it looks and sounds (`trolley.md` is the rest)

**The look** (the brief is `docs/raceamate.md`; the film of it is in `docs/raceamate/`)
- The sun never moves (`SUN`, `DAY` in `look.js`), so its relief is baked into the pictures (`tools/trolley/look.py`), and one shadow map of the whole country is drawn once while it loads. Each car's shadow is its own shape thrown sixteen ways round, one draw for everybody.
- Lidl's and our own materials are told about the sun by `sunlit()` and put back by `unlit()`. Anything new and lit in this mode: call `view.sun()`.
- `grow.js` makes everything from one seed. Its order matters: put new things at the end, or everything after them moves.
- **What's seen from where:** `assets/trolley/look/seen.json` says which still things show from each 5 m of the lap; the rest aren't drawn. After changing Lidl, the track or `grow.js`: `rm` it, then `node tools/trolley/seen.mjs` (about 15 minutes). A thing it doesn't know is always drawn.
- **Lidl and the country are pools** (`thin.js`): everything that shares a material is one shape in thousands of small squares, and only the squares that show from the camera's two metres of floor (or that 5 m of the lap) are sent, in one draw. `thin.bin`: triangles of Lidl nobody can ever see. `shows.bin` and `zones` in `seen.json`: which squares show from where. A square that isn't listed is always drawn, so a stale list costs triangles, never a hole.
- **After changing Lidl, the track, `grow.js`, `props.js`'s barriers or a square's size in `thin.js`:** if Lidl changed, `node tools/trolley/thin.mjs`; then four at once of `SIZE=1280 node tools/trolley/zones.mjs <folder> 0..3 4`, then `... <folder> join` (about 20 minutes). `node tools/trolley/same.mjs <folder>` compares it dot by dot with nothing left out.
- A shape made out of another needs its OWN copy of the corners (`clone()`): the old one is swept up by `js/memory.js`, and what they shared goes with it.
- **Who's watching** (`mates.js`): five of the squad who aren't racing, from `assets/fives/*.fan` (KICK ABOUT's crowd: about 7,000 triangles each, one draw each). `SPOTS_` is where they can stand: every few metres of the lap was tried with the scenery in, and those are where you can see somebody as you come up. One who's well behind you goes on to the next. They look, clap, hop or sulk, with seconds between, and ease from one to the next (`PART=alive` fails on a jump).
- The others glance across at whoever's alongside (`glance()` in `cars.js`). Nothing nearer the camera than about a metre is drawn whole (signs, boards, boost puffs).
- The camera keeps out of `HIGH` (`track.js`): `TALL` and the long shelves. `TALL` alone is what the squares were worked out with, so leave it.
- **What you hear:** your own car, the nearest three of the others from where they are, the sea by how near it is, claps, and the game's own background recordings by where you're driving (`ambZone`, put back after). `round()` in `index.js`.
- `life.js`: bunting, sheep, gulls and rooks, one draw, moved by the graphics chip.
- From across the car park Lidl's inside is a picture of itself, taken as it loads, which fades as you come up to the glass.
- `js/memory.js` sweeps up any picture that isn't in the scene yet: ours have `userData.keep`. Without it the country came out black now and then.
