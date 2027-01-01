# For KICK ABOUT 2: the movements the people at the ground need

**Done for the people there are** (`js/fives/real.js`, with `js/fives/folk.js`): anybody near the camera who has a body in `BODIES` is a proper one, outside and along the walkway, and so are the 16 nearest of the crowd that only stands there (`stands.js`). **Another person: one line in `BODIES`, `{ name: the id in folk.json, sex, age, jobs: ['fan'] }`, and nothing else.** All fifteen people are in (`BODIES` in `cast.js`). Still the light body: the two learners on the motorbike training (they need lids) and whoever's past 40 m.

Who's where, what they're at and when they change is done (`outplay.js`, `arrive.js`, `sideplay.js`). `js/levels/cast.js` turns it into **one list**, and everything's drawn from that. To put a proper body in:
1. Add it to `BODIES` in `cast.js`: `{ name, sex: 'm' | 'f', age: [from, to], jobs: ['fan'], moves: [the names it has] }` (leave `moves` out if it has them all). It goes to whoever it suits, spread out so nobody's stood next to themselves. Do it before `buildCage` and `makeFolk` are called, as that's when they're given out.
2. Put your drawing in `drawn.by = (where, list, count, camera) => {}`. It's called for every picture, `where` 'out' (the opening) or 'side' (all match), with only those who are in the picture, close to, and have a body. Draw the first `count`. Don't keep the list.

Anybody far off, without a body, or in a movement theirs hasn't got, stays the light body, and so does everybody until there's one in `BODIES`. Their shadow on the ground's still drawn for you. **What's in their hands isn't:** `left` and `right` say what it is.

**Each one on the list:** `sex`, `age`, `kid`, `build` (0.94 to 1.14 wide), `job` (fan, steward, cafe, skater, learner, sub, manager), `team` 0 or 1, `top` / `legs` / `skin` / `hair` / `hat` (linear colours; 'team' is their side's shirt colour, no hat is null), `long`, `bald`. Then, now: `x y z yaw` (metres, yaw 0 faces +z), `size` (1 is 1.77 m), `mv` and `at`, `arms` and `armsAt`, `step`, `head` and `nod` (radians: where they're looking, and at the side that's the ball), `left` / `right` (1 pie, 2 phone, 3 tea, 4 lead, 5 can, 6 money, 7 boots, 8 sports bag, 9 brolly, 10 cigarette), `v` (a number of their own, to pick between several of the same movement), `rate`.

`at` is seconds since it started; for a loop it's already going at their own `rate`. **For `walk` and `jog` it's 0 to 1 through two steps, 0 the left heel landing, and `step` is how many metres that covers,** so the feet don't slide. I move them along the ground: every movement has to be on the spot. Fade between two over about 0.3 s.

**The whole body (`mv`), the most used first**
- Loops: `walk`, `stand`, `stand pocket` (one hand in), `stand pockets`, `stand fold`, `sit`, `sit knees` (elbows on knees), `stand rail` (leant on it, 1.1 m up), `stand hips`, `sit edge` (legs over), `jog` (2.4 m/s), `stand toes` (a child at the rail), `stand wall` (back against it)
- Once: `turn`, `bend` (down to a bag, a boot or a dog, and up), `stretch` (not used yet)
- A goal, theirs: `goal arms`, `goal fist`, `sit goal` (up off the bench and down again), 4.4 to 5.6 s. A goal against: `gutted head`, `gutted hips`, `gutted turn`, `sit gutted`, the same. Just wide: `near head`, `near up`, `near lean`, `sit near`, about 2 s

**The arms and head over the top of that (`arms`, '' for nothing)**
- Loops: `bag`, `listen` (a nod now and then), `carry` (a tea, can or pie in front), `phone` (looking down at it), `pocket`, `call`, `film` (both hands up), `lead`, `pockets`, `chin`, `smoke` (to the mouth every 4.4 s), `counter`, `beckon` (waving a car back), `legs` (holding a child's, on their shoulders), `hips`, `fold`, `shoulder` (a hand on a mate's)
- Once: `talk` (2 to 3 s, the one that's seen most), `drink`, `eat`, `wave`, `point`, `clap`, `rub`, `shout`, `reach`, `pay`, `watch` (not used yet), `open` (what was that?), `arms up`, `hands on head`, `hug`, `stop`

**First two bodies:** `walk`, `stand`, `stand pocket`, `stand pockets`, `stand fold` with `talk`, `listen`, `carry`, `bag` cover most of what's seen. **Most use from variety:** three or four different `stand`, and two each of `walk`, `talk` and `listen`; pick with `v`.

`own` (skateboards, bikes, the fall, the child on the shoulders) stays the light body: it's worked out to fit what they're on.

Test: `node tests/run.mjs whosthere` (`SAY=1`: how many seconds of each there are).

---

# KICK ABOUT's opening: the owner's brief of 31 December 2026

**The owner's words:** "I want an animation like fifa where it starts outside the stadium and zooms in to see players warming up and cuts to different players doing different things too"

And, the same evening, about all the movement: "When you're done with the animations, treat it as your first draft": make it, film it, pick it apart frame by frame, make it again, and show the second one.

It's the TV programme before the match. Ours, start to finish: no shot, music, caption style, logo, player or crowd noise of FIFA / FC or any real broadcaster.

## The shots (13 to 16 seconds, dusk, the floodlights on)
1. **Outside (about 4 s).** High up over the ground from a few streets away: roofs, trees, the four floodlights glowing, warm windows. Fans walking in in twos and threes, a queue at the turnstiles, a burger van with steam coming off it, parked cars, the ground's name over the gate. The camera flies in low towards it, one smooth move that starts slow, speeds up and settles.
2. **Over the stand and in (about 2 s), no cut.** Up over the roof's edge, the pitch opening out below, all twelve out there warming up and the crowd filling up. This is the shot people will remember: get this one right first.
3. **Cuts to the players (6 or 7 of them, 1 to 1.6 s each), close, each doing something different**, whoever's really in the match, the person playing always one of them: a keeper beating away shots from a team mate; two pinging passes, one touch; keepy-ups, and one who loses it and pretends they meant to; a hamstring stretch; holding a foot behind them, wobbling, a hand on a mate's shoulder; shuttle runs, touching the line; a header back to whoever threw it; a shot that hits the top corner, the net rippling; doing up a lace; a wave up at the crowd; somebody on the touchline finishing a pie. Low angles, long lenses, a slow push or drift in every shot, the pitch soft behind them. Each has a small name plate at the bottom edge (name and number), never over their face or the middle of an upright phone.
4. **The last cut goes to the centre spot**, the teams in their places, and the camera eases into the match's own camera without a jump: the whistle.

## Settled
- Tap anywhere (any key or pad button) skips to the kick-off at once. A small SKIP at the edge says so. A second match in the same sitting gets a short one (over the stand and in, 3 to 4 s).
- In a room everybody sees it, it's the same for all, and kick-off is at one moment for everyone: when they've all seen it or skipped it. Whoever skips sees their team in their places while they wait, never a black screen. No server change.
- Nobody appears twice in the ground or outside it (the fans outside aren't the squad). Who does what suits them (the squad's own jokes: `docs/characters/`, `js/chars.js`), nothing private.
- Real recorded movement (CMU motion capture, free to use, as MOVES does: `tools/fives/moves.py`), on everybody's own body, joints inside `js/joints.js`, feet that don't slide, the ball really touched. New bodies for everybody are on their way, so nothing may depend on one body's sizes.
- The camera never jolts; no lens flare, no speed lines, no fades to black between shots: straight cuts on the beat.
- Sound: made as the rest of the game's is (`js/audio.js`, or public-domain recordings listed in `assets/sfx/CREDITS.md`): distant crowd outside, louder as it comes over the roof, thud of balls, a whistle, a tannoy mumble. No real songs or chants, no new voices.

## Whose it is
One computer, `claude/kickabout-opening`, off `claude/kickabout-look` (which already holds the others' work). Yours: new files `js/fives/opening.js` (the shots), `js/fives/warmup.js` (what the players do), `js/levels/groundout.js` (outside), their data and tools, their test. The rest belongs to KICK ABOUT 1 (rules: when the match starts, `index.js`, `net.js`), 2 (`anim.js`, how bodies move) and 3 (the ground, crowd, camera): the one-line hooks you need in their files, ask them for or make and tell them (`send_message`; ids in your first message). `git fetch` and merge theirs often. Push every step that works, small commits, `[skip ci]`.

## The limits
Exactly `docs/kickabout.md`'s, during the opening too. It starts the moment the loading picture goes, and it may not make loading longer: outside is small and baked beforehand, gone from memory once the match is on. Nothing popping up, nobody frozen, nothing half-loaded in any shot. Count it, don't guess. Never by lowering resolution or anybody's detail.

## What the owner gets
A film of the whole opening on an upright phone (30 frames a second, under 4 MB, in `docs/kickabout-opening/`), then the same on a wide screen. Second draft, not the first. Nothing goes live until they say so.

## Handover, 1 January (evening): the whole of it, on the Astro
**What happens** (16 s; about 4 s the second time: over the fence and in): over the car park, past the cafe's queue, the huts and the path to the gate, the skatepark, up over the fence and down to the twelve (7.3 s, `js/fives/flight.js`), six close cuts (7.45 s, `js/fives/warmup.js`), then the centre spot and into the match's own camera (1.25 s).

**Outside** (`js/levels/outplay.js`, 71 people, laid out on the built ground's own positions; `js/levels/outfolk.js` draws them): a queue that moves up, pays and walks off with a pie or a tea; two cars being got out of and one unloaded; twos and threes on the path to the gate; mates in both huts; a skater, a BMX, a few watching; a learner and an instructor; a dad with a kid up; a hug; somebody on the phone; a steward; a dog walker.

**Told to whoever has the ground**
- `js/levels/walls.js` `cutBlocks` used to shuffle the land's triangles in the real game, so grass came out over every path, the car park and the skatepark. `tools/cage/look.mjs` doesn't go through it, so it never showed there. Now anything solid that writes no depth keeps its order (`tests/laid.test.mjs`). Keep `depthWrite: false` on the land.
- Seven parked cars (`AWAY` in `outplay.js`) are put away while the opening's on, as ours stand there, and come back after. It finds them in `cage.spots.cars`, a sort at a time, in the order they're drawn: keep the two in step.
- It also reads `cage.spots` for the hatch, huts, cones and ramps through `tests/outplay.test.mjs`: move one of those and that test says who's standing in it.
- The people use the land's own light numbers (`uAmb uGlow uSun uSunC uBnc`): a new one needs adding to `LIGHT` in `outfolk.js`.
- `js/levels/groundout.js`, `assets/cage/out.bin` and `tools/cage/out.mjs` (the old lane) aren't loaded by anything now: they can go.

**Checked** (headless Chromium, this code): `fivesopening` alone (four different matches: 16.0 s, at most 61 draws and 438k triangles upright; 61 and 483k on the wide film) and in a room (one skips and waits, somebody comes in, the host goes: everybody still there plays), `outplay`, `laid`, `lint`, `fivesview`. Films: `docs/kickabout-opening/whole-opening.mp4` and `whole-opening-wide.mp4`, both under a sunset (`SKY=` picks another; the sky's rolled for each match).
Failing, and the same without this work (run on `claude/kickabout-astro` itself): `fivesgoal`, `fivesui`, `fiveslook`, `fivescam`, and `fivesroom` (it asks for a rain option that's gone). `fivesim` fails too, and nothing it tests was touched here.
Not checked: a real phone. How long the longest stop is, and loading, were never timed on one (making everybody outside took 46 ms here, in Node).

**Not right yet**
- The camera still turns quickest (67 degrees a second) between the huts and the skatepark; slower, and an upright phone never sees the huts.
- No sound of its own.
- Connor's shoulders puff up when he crouches. Orange shirts glow a little from far off (the match's own glow).
- The skater and the BMX are on screen for under a second on an upright phone; the learner on the motorbike pad and the dog walker aren't on the way in at all unless the screen's wide.
- `LOOK`: the far copy of a body (`lods.mjs`) is worth another look on the squad's newest bodies.
- `fivesmoves` picks a different match each run and fails now and then on how near a boot gets to the ball, with this work and without it.

## Older: the second draft's notes (the lane is gone)
The second draft ("everybody alive": the owner, 1 January). Since then the place has changed to the Astro at Waterside Farm (`docs/kickabout/astro.md`, on its way on `claude/kickabout-look`), so the lane, its houses, the gate, the pie van's place and the stand with the roof are going. Nothing of the second draft has been filmed, and nobody's been watched close up.

**Done and wired in**
- `js/fives/warmup.js`: all twelve have a job (ROLES, at the top), timed so the best of each comes as the picture cuts to them: two keepers being shot at, two passing first time, one keeping it up, one touching his toes, two at headers, one waving, one with a pie (whoever likes one best). Up to 14 balls in one more draw. `opening.js` runs it while the camera flies in.
- Hooks for it, all doing nothing in a match: `anim.js` (`m.eye` what they look at, `false`: the recording's own head; `m.clip`, `m.lay`, `m.low`, `strike.how`), `moves.js` (`pace()`, `flick()` for keeping it up, a take's own arms while stood still), `view.js` (`view.also`).
- `tools/fives/opening.mjs`: `TOP=1` says what the triangles are. `tools/fives/moves.py`: `w=1` reads only the 'w' takes again and keeps the rest of the file as it is.

**Written, not wired in**
- The six close cuts: `W.shots` (who, when, how long), `W.shotAt(t)` and `W.look(i, t, tall, out)` (the camera, upright and wide). `opening.js` still goes from the fly-in straight to the centre spot. No name plates either.
- `js/levels/outplay.js`: 106 people outside, each one's job as data (where, what, when), plain sums, 0.04 ms a frame in Node. Nothing loads it: `groundout.js` still draws the first draft's people, and its shader has to learn the 28 numbers each (`N` says which): two-bone arms to a hand's place, lean, head, crouch, sat on shoulders, what's in each hand. It's all laid out on the old lane (`LANE`, `GATES`, `VAN`, `STALL`, `CAR`), some of it typed straight in, so moving it means an anchor and a turn for each little scene. Still to fix: 12 pairs walk through each other in 6.5 s (three in the first 3 s; most of it by the scarves and the phone). No skateboard, BMX or motorbike yet.

**Recordings added to `moves.bin`** (CMU, tagged 'w', 509 to 574 KB; seconds of the recording; `take()` counts from the start of the piece)
| Take | Seconds | For | Used |
|---|---|---|---|
| 14_20 | 14.9 to 22.4 | up on his toes, down to touch them, twice | toes |
| 13_26 | 20.2 to 24.3 | a wave up at the stand (he steps about in it) | wave |
| 42_01 | 4.2 to 9.3 | a knee up and round, each leg | no |
| 26_09 | 0.4 to 3.9 | down to a boot: a lace | no |
| 14_06 | 13.6 to 19.2 | knee to elbow | no |

Looked at, good, not added: 14_20 25 to 30 and 13_29 16 to 21.5 (hand to the other foot), 13_29 23.5 to 31 (high knees) and 32 to 38 (squats), 14_06 20 to 26 (side bends), 77_21 1.8 to 5.2 (leg stretches), 49_18 4 to 9 (stood on one leg), 79_15 1 to 6 (eating a sandwich), 79_06 (a handshake), 79_36 (answering a phone).

**Checked**
- On an upright phone (390x844) at 4.8, 5.4, 6, 6.8 and 8.8 s: the opening loads and goes into the match with no page errors; 25 to 38 draws, 168k to 287k triangles. In those stills a keeper's down for a shot and the pair have their ball. `fivesmoves` passes with the new file. That's all.
- NOT checked: eslint (it skips files outside its own folder when called from `tests/` here), whether the 'w' takes really play on a body, the boot under the ball in the keep-ups, the headers and the catch, the pie in his hand, any cut's camera, a wide screen's triangles (the first draft's worst was 475k), loading, rooms, and leaving or joining part way.

**Next three**
1. Film each job for 3 s close up, the 'w' takes first, and put right what's wrong.
2. Wire the cuts into `opening.js` between the fly-in and the last one, with name plates and SKIP, and count it upright and wide.
3. With the Astro's plan in, give each scene outside an anchor, teach the shader the 28 numbers, and turn the 12 pairs into a test.

## The people at the side, all match long

`js/levels/sideplay.js` (who, and what they do: plain sums), drawn by `makeSide` in `js/levels/outfolk.js`, put up and run by `js/levels/cage.js` (its `side`). Test: `tests/sideplay.test.mjs`.
- **The walkway (right):** somebody filming, two mates nattering, a kid up on tiptoes at the rail, a pie, arms folded, somebody who goes for a tea and comes back, a shouter, a dog that gets a fuss made of it, two who come in off the path for a look and go again, and one who takes the ball bag out through the gate and back (it opens: `cage.gate` is driven from here now).
- **The managers' side (left):** a manager each (pacing, shouting, pointing, asking the bench what that was), four subs each passing a bottle along, one each jogging and stretching.
- Each has a loop of 48 to 160 seconds that joins up. On top: heads follow the ball; a goal gets one side's hands up and puts the other's on their heads; a near miss. Those come off `cage.roar` / `ooh` / `hush`, which the match calls already.
- **Rain:** brollies and hoods, here and for everybody outside.
- **Where they stand** is off `cage.spots` (`walkway`, `dugouts`). They took the places of the crowd's own people there: `Stands` is told who to leave out (`side.taken`).
- **Cost** against the old crowd, 28 fixed cameras: upright 4,000 triangles and 3 draws fewer on average (worst view 3,300 more); wide the same on average (worst view 12,300 more). Past about 70 m they aren't drawn.
- **Not done:** nobody wheels a bike through (no room to turn it), no manager sits down, and the bib's already on.

## The slow way in, 2 January: who's where, for the camera
90 people outside now (71 before). New: `js/levels/arrive.js` (the way in, the sports centre's doors, the skatepark); the rest is still `outplay.js`.

**Cues.** Each set of people counts its seconds from when the camera gets to it, and is already at it before then (sat, stood, walking up, going round). `makeFolk(5, SLOW)`, with `SLOW` from `js/levels/outplay.js`: `{ gate: 0, centre: 3.5, cafe: 10.5, huts: 13.5, skate: 15.5 }`. Those suit a 24 s flight at about 8 m/s; set your own. `makeFolk(5)` (as `opening.js` has it today) starts everything at once, as before. Everybody has something to do till about 9 s past their cue.

**Where to slow down** (plan metres; seconds after that place's cue)
- `gate`, from 150, 130 looking to 131, 110: a couple crossing in front (one says thanks to the car), two cars turning in and waiting for them. 0 to 3 s.
- `centre`, from about 124, 98 looking to 117, 74: the doors at 118, 73 slide open, two out with gym bags (0 to 3 s); a bike goes by (up to 6 s); a smoker at 114, 69; two kids and the kit bag, one running on and then having to wait (-1 to 5 s). A car backs into the space at 117, 82, waved back (1.3 to 6.6 s): best from 112, 90.
- `cafe`, 84, 69 looking to 79, 62: money over, a pie back, the line moves up (0 to 7 s).
- `huts`, 65, 63 looking back up the path to 75, 75: the walkers come right at the camera.
- `skate`: dropping in at 69.7, 33.1 (1.2 s), up over the box at 55, 27 (5.2 s). Coming off at 49.3, 19.3 (1.9 s), sat there, up by 6.3 s, off after the board: best low, from 52.5, 22.5. A few sat on the edges at 50, 32 and 57.6, 35.4.

**What the camera should have in view, 12 to 21 s** (bare grass and concrete before). Seconds from the start, where it's looking, on a camera going 88, 69 / 78, 69.5 / 68, 65 / 59.5, 59.5 / 52, 50.5 / 50, 38.5 / 46, 26 / 37, 13.5:
- 11.7 to 69, 64.5: the end of the cafe, the huts, the whole path busy. 12.9 to 71, 72: the ones walking up, coming right at it; the child up on the shoulders is here.
- 14.2 to 61.5, 67.5: into the second hut. 15.3 to 53, 50: on down the path. 16.9 to 57, 34.5: the three stood on the ramp and the one sat on its back.
- 18.7 to 49.6, 19.6: the fall, and hold it there till 20. Then up and over to 38, -6: the three on the far ramp, and the crowd behind the fence as it comes over.
- Still quick and bare for about half a second, as this trial turns at 14.5 and at 21: turn sooner or slower there. It's filmed in `docs/kickabout-opening/outside-slow.mp4`.
- **No close shot of whoever falls** till they've a proper body. They'll need one more movement for it: `fall`, once, 4.4 s (off the board, down on their backside, a hand on a knee, up).

**Cars put away** while the opening's on: 19 (`AWAY`), as the lane from the way in to the cafe was full of parked ones. Their shadows go with them (`uAway` in `cage.js`'s ground shader). **The ones that drive are the ground's proper ones now** (739392b0): after `makeOutside`, call `folk.drive(outside.motors)` once. Brake lights, the hump and clearing the lane are done for you. The two stood with a boot or a door open are still my plain ones, as the proper ones don't open.

**With the newest ground (8f5df497), its doors, porch, bollards, bench, bins, hump and lamps:** everybody goes round or over them, the lamps light them (`cage.street`), and the doors that slide are mine, over the ones painted there.

**Too many triangles with `outside.js` on**, in the real game, where 500,000 is the limit (at most 76 draws). Wide: 554,000 at 0.1 s, 612,000 at 2.5, 575,000 at 4, 568,000 at 10, 377,000 at 14. Upright: 559,000 at 0.1, then 382,000, 379,000, 476,000 and 327,000. At 0.1 s, wide, the same view without it is 441,000. What's big in it: the proper cars (up to 159,000 close to and 63,000 further off, less whatever's out of range), tufts 41,790, the front and the way in 15,930. Also there and not seen from outside: the squad's spare balls, 25,920. The opening as it is today, without it: 455,361.

**Changed in the ground's own files, for whoever has them next:** `motors.js` `car.up(m)` (the ground's higher there: the hump); `outside.js`, the plain cars' shapes now say how big they are, as the game's memory clean-up threw an error every time round while it was up, and let go of nothing.

**The ramps aren't hollow any more:** `tools/cage/place.mjs`, in `ramp()`, the riding side's four corners were in the wrong order. `cage.bin`, `outside.bin`, `sun.webp` and the two `MADE` lines are built again with it. Whoever builds the ground next: take that one line, and build; don't merge the built files.

**`tests/cage.test.mjs` fails because of the people at the side** (not the ground, which passes by itself at 150,464 triangles and 30 draws): with them it's 167,537 and 32, where that test's limits are 155,000 and 30. The whole match is still well under 500,000 and 90. The limits haven't been touched: they want setting again once the proper bodies are in, as those change the count anyway.
