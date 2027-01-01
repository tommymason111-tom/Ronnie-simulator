# KICK ABOUT: how they move

Everybody on the pitch runs, stops, cuts, side-steps, passes and shoots off recordings of real people (the CMU motion capture set, free to use), bent to fit the match.

| What | Where |
|---|---|
| Recordings to data | `tools/fives/moves.py <bvh folder> assets/fives/moves.bin` (`get=1` fetches missing takes, `PRINT=1` lists them). 5,939 frames of 75 takes, 497 KB, loaded with the mode |
| The pick, the feet, the kicks | `js/fives/moves.js` (`Moves`, in place of `js/gait.js` on the pitch; if the data doesn't load, the old gait carries on) |
| What the match asks for | `js/fives/anim.js`: `ball` (`man.strike`, `man.touch`), `saving` / `stretch` / `gather` (`man.save`), `nodding` / `meetHead` (a header) |

- **The pick:** about eight times a second each player's feet, hips and next 0.7 s of path are held against every moment there is, both ways round; the nearest one carries on from there and the difference dies away. It's all off the match's state, with nothing random.
- **Feet:** one that's down is held to its spot on the pitch; if it can't be reached it takes a step.
- **Kicks:** the recorded kick whose feet are nearest, started so its hit lands when the match says, and the boot taken to the ball. A shot then swings through straight, further the harder it is.
- **Keepers:** the dive's played so full stretch comes as the ball does; tipped over by how low the ball is, and taken off from where that puts the hands on it. `sv.gx/gz` is how far he's drawn from the match's place for him, walked off once he's up. A `miss` falls about 20 cm short on purpose.
- **Everybody's own way:** `OWN` in `moves.js` (arm swing, elbows, lean, bounce, stride, width, roll). Nothing depends on one body's sizes.

- **One named take, by itself** (the warm-up): `body.g.take(name, { from, to, rate, mir })`, true if there's one of that name; `taking()` while it's on, `end()` to stop it. Feet, legs and everybody's own way as in a match; whoever calls it moves the body along (`moveVel`). The takes go in `moves.bin` by `tools/fives/moves.py`; tagged `w`, a match never picks them.

## Measuring it
- `node tools/fives/moves.mjs <out> run,cuts,side,kick,pass,volley,header,save lewis,ronnie`: drills, filmed and measured (`FILM=0`: numbers only; `CAM=front`; `ROOT=` another checkout, for a before-and-after).
- `node tools/fives/play.mjs <out>`: a real match on an upright phone, the same numbers (`FILM=1`: the game's own camera).
- `tests/fivesmoves.test.mjs`: the limits.

## Still to do
- The replay's tape (`js/fives/replay.js`) keeps no `strike`, `save` or `touch`: a replayed kick is worked out as the ball goes, and a replayed save has no hands on the ball.
- One-frame lurches of up to 0.16 m in a dive as the ball gets there.

**The warm-up before the match** (`js/fives/warmup.js`): a body can be told where its feet, hips and hands go outright (`g.told`, read by `posed()` in `moves.js`): touching toes, a foot held behind, touching the line. Nothing in a match sets it, and a match never reads it.
