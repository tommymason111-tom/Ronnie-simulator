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

## How it stands (1 January 2027, the first whole draft)
`docs/kickabout-opening/opening-upright.mp4`: 15 seconds, upright. Not live. Suggested update note: "KICK ABOUT starts like the telly: in over the ground, round everybody warming up, and down to kick-off."
- **Shots:** down the lane to the gate, over the stand and in (7.1 s, no cut); a pass, two stretching, a save, keepy-ups, two jogging (6.5 s); down into the match camera (1.5 s). If you're shooting or finishing a pie, one of the five is you doing that.
- **Counted (simulated, upright):** at most 47 draws and 343k triangles (limits 90 and 500k). Peak while loading 516 MB with it and 551 without, one run each, so it adds nothing that shows over the noise; both are over the 500 limit. Settled 247 against 245. To fetch: about 490 KB for outside, 110 KB for the stretches.
- **In a room:** tested with one skipping early, one leaving, a newcomer, and the host leaving (the match carried on with the other phone as host). A phone asleep is only reasoned through: 15 s, then the others start.
- **Not measured:** the longest stop on a real phone, the match step's cost, how it sounds to an ear, the wide screen as a film (stills only).

### What a harsh critic says, worst first
1. ~~The ref walks in front of the keepy-ups.~~ Fixed. 2. ~~A black tree fills the picture over the gate.~~ Fixed (two of the trees in `tools/cage/ground.mjs` moved).
3. The stretching pair hold still and are the smallest in the picture; the bent-over one's face can't be seen.
4. The passer's mate is never in shot, so it's one man and a ball; his face is the darkest.
5. The pitch behind is as sharp as they are: no soft background. Costs a second pass over the picture; needs deciding.
6. The back of the main stand is nearly black as we go over it.
7. Nobody loses the ball and pretends they meant to, holds a foot behind, waves, or does up a lace yet.
8. The keeper's cut holds on him lying down for the last half second.

### For the others
- LOOK: `tools/cage/ground.mjs` has two trees moved off the gate's corner, and `cage.bin` built again; `crowd.js`: the ref waits by half-way in the phase 'warm'. MOVES: `addTakes`, `gaze`, and the arms left alone while `g.own`; your `body.g.take` came after and could take over from it.
- Failing before this and without it: `fivesview` (chloe's hand 3.2 cm under in a tackle, the same on the moves branch), and `fivesmoves`' saves now and then (whatever the match is doing at the 14th second).

### Since then (1 January, the Astro)
The ground's changed to the Astro at Waterside Farm (`docs/kickabout/astro.md`, its branch), 42 x 68 m. So the lane, gate and stand in this film go, and point 6 above goes with them. The keepers' and shooters' spots and where balls stop now come from `PITCH`; the rest are set round the centre spot. Still to do once the ground's there: the flight (`FLY`), the cuts' backgrounds looked at again, and the best of `claude/kickabout-opening2`'s warm-ups and cuts taken into these.

### The warm-ups combined (1 January, later)
`docs/kickabout-opening/cuts-upright.mp4`: the six cuts and the way into the match, upright, silent. The warm-ups are now `claude/kickabout-opening2`'s (merged at 456fdee), in this opening: a keeper down for a save, two passing it first time, one keeping it up till it comes off his shin (and he points after it: he meant that), a hamstring, a shuttle with a hand down to the line, and a foot held behind with a hand on a laughing mate's shoulder. Whoever's playing is always in one; a shooter, the other keeper or whoever's got the pie takes one over.
- **Changed from theirs:** both passers are in the picture, all of them, with the ball going between; the passers and the keepy-ups are turned to face the big light, so their faces are lit; the thuds are wired to the sound; the ref stands by the fence, out of every cut, from the start. Points 3, 4 and 7 above are done (no wave or lace).
- **Counted (simulated):** 44 draws and 311k triangles at most upright; wide stills 367k. 16 s in all. `fivesopening` passes (by yourself, in a room, the host leaving), and so do `fivesmoves` and `fivesroom`; `fivesview` still fails on chloe's hand, as it did before.
- **Critic, worst first:** the near passer's back takes up half the picture; the keeper's on the floor for his last few frames; the runner's close to the lens as he turns away.
- **Not used any more:** `assets/fives/warmup.bin` and `tools/fives/warmup.py` (nothing loads them: the recordings are in `moves.bin` now). Left where they are, to go when it's tidied up.
- **Waiting on others:** the new way in needs a ground on `claude/kickabout-astro` (only the plan's there so far). The random skies (`js/skyroll.js`, `claude/graphics`) aren't wired in yet, so the cuts have only been seen at dusk. When the Astro has its own light, whoever the picture's on has to face it again: `PAIR` and `ups` in `js/fives/warmup.js`. `js/levels/outplay.js` came with the merge and nothing loads it: it's KICK ABOUT 5's.
- **No more films on the old ground** (the owner, 1 January, passed on: "Cage intro much better but stop recording these as we're working on new map"). `cuts-upright.mp4` was made before that came. The next film is the whole opening at the Astro, once there's a ground on `claude/kickabout-astro`; till then, stills for checking only.

## From the sports centre's doors (1 January 2027, the newest): what it is now
**The one to show: `docs/kickabout-opening/astro-entrance-upright.mp4`**: 44 s (the last second is the match), upright, golden hour, silent. Not live.
- **The owner:** start from Waterside's entrance and go slower, so everything's seen. And where the entrance is: "on the front of the building facing the road near the train track on the far right of the front", none on the left (the car park's side).
- **The way in** (`js/fives/flight.js`, 34.3 s, one move, no cut): the sports centre's doors, round past the trees to the WATERSIDE FARM sign as a red car turns in, along the centre's white side, down the car park, the cafe and its queue, the huts, the skatepark, over the walkway and its fence at halfway, down to the two passing. Then the six cuts as they were.
- **How fast:** never over 9.8 m/s, 5 to 6 at each place, never turning over 29 degrees a second; each place in the middle third for 1.5 s or more, and nothing solid within a metre of it (`tests/flight.test.mjs` holds all of it; `NEAR=1` lists what it comes close to). 22 to 25 s was hoped for: it's about 250 m, and at that speed it can't be less than about 30.
- **Which one you get:** the whole of it for the first match since the game was opened; AGAIN gets the short one (from the skatepark on, same speed). In a room everybody gets the same one and the match waits for the last. SKIP's there from the first moment.
- **The doors moved** (`tools/cage/wayin.mjs` `front()`: `E` is the front's end wall, `D` the doors along it; `tools/cage/place.mjs`: the far version, and a lamp post by them; `js/levels/arrive.js` `FRONT`, `ROAD`, `DOOR`: the people there, a place of their own in time, `cues.doors`). The car park's side has windows where the false doors were. `WAY` in `tools/cage/outside.mjs` follows the camera.
- **The cars that drive** are the ground's proper ones now (`swap` and `drive` in `js/levels/outfolk.js`). So is the one by the cafe with both doors open: only its open doors are ours (`C.w` in the shader). The one with its boot up is still plain: the proper ones' don't open.
- **Counted (simulated):** upright 53 draws and 393k triangles at most, wide 57 and 446k (counted just before the last car by the cafe became a proper one) (limits 90 and 500k). Loading peak 482 MB in one go (limit 500).
- **Looked at:** golden hour upright and wide, night and rain upright.
- **Tests:** `flight`, `outplay`, `outkeep`, `laid`, `fivesopening` (by yourself, in a room, the host leaving) pass. `cage` fails on one line, as before this: 167,599 triangles by the pitch against 155,000, the people at the side.
- **Not checked:** a real phone, how it sounds, a pad or key to skip.

### For the others
- LOOK: the built files (`cage.bin`, `outside.bin`, `sun.webp`, both `MADE` lines) are built again. Take the changes in `tools/cage` and build; don't merge them.
- LOOK: `js/levels/motors.js`: the ones to drive are a draw of their own (four in all). One of them a long way off had every parked one before it drawn in full. `makeMotors` is waited for now (`await`), its four piles each in a turn of their own: the page's own longest hold there went from 36 ms to 18 (simulated). What's left of the long stops is the graphics side building the cars' shaders, which here is done in software.
- LOOK: `js/levels/outside.js`: the cars' second shape is marked `keep` and `keepCPU`. Without it `js/memory.js` took it off the chip while it waited its turn, and the picture stopped dead when the opening came on. Anything swapped in and out of the scene like that needs the same. It stopped it again as the opening ended, which is the crash KICK ABOUT 3 traced. `tests/outkeep.test.mjs` fails without either mark.
- MOVES, and the people: everybody outside is still the plain body. The camera's 5 m from some of them by the cafe and the skatepark, so that's where proper ones show most.

## At the Astro (1 January 2027): the whole opening, before that
**Then: `docs/kickabout-opening/astro-golden-upright.mp4`**: 16 s, upright, golden hour, silent. (`astro-upright.mp4` was the try before it, with nobody outside.) Not live. Merged: `claude/kickabout-astro` at 018eecc, `claude/kickabout-opening2` at 7effca5.
- **The way in** (`js/fives/flight.js`, 7.3 s, no cut): KICK ABOUT 5's start (the car park, the cafe's queue, the huts, everybody walking in), then across the skatepark and in over the fence by halfway, so no floodlight's mast goes through the picture, down to the two passing it. The camera's here now; the people outside are theirs (`js/levels/outplay.js`, `outfolk.js`).
- **The six cuts** are turned to face whatever light there is (`turn` and `way` in `js/fives/warmup.js`): the floodlights, or the sun when it's out. The sky's the match's, so it's the same on every phone.
- **Skies:** all nine looked at, in stills (`SKY=fog node tools/fives/opening.mjs ...`).
- **The ground by the cafe** (`js/levels/outbits.js`): tracks worn where everybody cuts across, ragged edges to the paths, kerbs, bins, a bike rack, the cafe's board and its opening hours, leaves. Two draws and one small picture drawn on the phone, there and gone with the people outside. The wear's a tint on the ground that's there, so it's right in any sky; bare earth only goes where there's grass (on a pale path it turns pink). A path moved in `tools/cage/place.mjs` has to be moved there too.
- **Counted (simulated):** upright 63 draws and 443k triangles at most, wide 65 and 481k (limits 90 and 500k: the wide one's close).
- **Loading peak (limit 500 MB):** 476 and 479 by `QM=load` (530 to 548 before). Watched closer, every 20 ms: 481 to 506 over ten goes, one of them past 500 (535 to 553 before). It wasn't the opening: the peak's the second the whole squad comes in, before the line-up, and nobody outside is made until after that. Each body's file stood there twice over once it was done with, and two people's pictures were opened at once. `js/ragdoll.js` gives each back as it's unpacked (`handBack`; `tests/bodyback.test.mjs`) and opens one at a time, in every mode, not only this one.
- **Tests:** `fivesopening` (by yourself, in a room, the host leaving), `fivesmoves`, `fivesview`, `laid` and `outplay` pass. `fives.test` ("a ball in the net wasn't a goal") and `cage.test` (crashes at line 19, reading 'hi') fail, and do on `claude/kickabout-astro` without this.
- **Not checked:** a real phone, how it sounds, a wide film, a pad or key to skip, a phone asleep.
- **Critic, worst first:** at night the car park and everybody in it are nearly black (lamps are on their way, from the ground's own builder); the near passer's back is a third of his cut; about 4.3 s there's a moment of bare concrete; the keeper's on the floor for the last of his.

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

**Cars put away** while the opening's on: 19 (`AWAY`), as the lane from the way in to the cafe was full of parked ones. They're left out when the ground's built now, shadows and all (`AWAY` in `outplay.js`, read by `tools/cage/build.mjs`), so there's nothing to put away. **The ones that drive are the ground's proper ones now** (739392b0): after `makeOutside`, call `folk.drive(outside.motors)` once. Brake lights, the hump and clearing the lane are done for you. The two stood with a boot or a door open are still my plain ones, as the proper ones don't open.

**With the newest ground (8f5df497), its doors, porch, bollards, bench, bins, hump and lamps:** everybody goes round or over them, the lamps light them (`cage.street`), and the doors that slide are mine, over the ones painted there.

**Too many triangles with `outside.js` on**, in the real game, where 500,000 is the limit (at most 76 draws). Wide: 554,000 at 0.1 s, 612,000 at 2.5, 575,000 at 4, 568,000 at 10, 377,000 at 14. Upright: 559,000 at 0.1, then 382,000, 379,000, 476,000 and 327,000. At 0.1 s, wide, the same view without it is 441,000. What's big in it: the proper cars (up to 159,000 close to and 63,000 further off, less whatever's out of range), tufts 41,790, the front and the way in 15,930. Also there and not seen from outside: the squad's spare balls, 25,920. The opening as it is today, without it: 455,361.

**Changed in the ground's own files, for whoever has them next:** `motors.js` `car.up(m)` (the ground's higher there: the hump); `outside.js`, the plain cars' shapes now say how big they are, as the game's memory clean-up threw an error every time round while it was up, and let go of nothing.

**The ramps aren't hollow any more:** `tools/cage/place.mjs`, in `ramp()`, the riding side's four corners were in the wrong order. `cage.bin`, `outside.bin`, `sun.webp` and the two `MADE` lines are built again with it. Whoever builds the ground next: take that one line, and build; don't merge the built files.

**`tests/cage.test.mjs` fails because of the people at the side** (not the ground, which passes by itself at 150,464 triangles and 30 draws): with them it's 167,537 and 32, where that test's limits are 155,000 and 30. The whole match is still well under 500,000 and 90. The limits haven't been touched: they want setting again once the proper bodies are in, as those change the count anyway.
### For the others
- LOOK: `js/fives/index.js` match camera sees 1300 m now, not 160 (the far trees and hills were cut off).
- Nothing loads any more: `js/levels/groundout.js`, `assets/cage/out.bin`, `tools/cage/out.mjs` (the old lane), `assets/fives/warmup.bin`, `tools/fives/warmup.py`. Left where they are, to go when it's tidied up.

## The outside finished off (KICK ABOUT 5, 1 January 2027)
Film: `docs/kickabout-opening/astro-entrance-upright.mp4` (the whole of it, upright, plain daylight).
- **Nobody flat near the camera** from the centre's doors to the walkway (stepped through, everybody in view within 24 m). Seconds into it:
  - 12 to 14, somebody rides past the centre's wall. 15.3 to 17, kit out of a boot: leant right in, a bag passed across, in for the other. Somebody paying at the hatch all the while.
  - 17 to 19.5, off the end of the cafe, somebody blows on a coffee, tries it, and it's still too hot. 18 to 20, somebody on a phone spots their mates, waves and beckons them over. 18 to 21, somebody crouched doing up a bike's lock at the stands, a tug at it, and up.
- **New movements** (`js/levels/acts.js`): `lock bike`, `boot kit`. New hand: `blow` (`js/fives/folk.js`). A whole thing of somebody's own is `p.does = [from, to, movement]` on a person in `outplay.js`.
- **The car with its boot up is in another bay** (`BAYS.boot`), as the camera never saw it where it was.
- **The turn to the sign** is at most 14 degrees a second (it was 29), a little earlier and steadier; `flight.test` holds it under 18. The leafy tree on that grass is further back and smaller, a bare one and a lamp post are moved, so the sign comes in with nothing in front of it.
- **The way in is flat now:** what looked like a pit was the dark speed hump with kerbstones over it. It's gone, and so is the lift cars had for it. The pavement's on the grass side of the kerb, comes down to the road at a dropped kerb with yellow bobbly slabs, and there are two broken lines across (`tools/cage/wayin.mjs`). A traffic light that was in the way is a push-button post.
- **Measured:** the cage test 154,370 triangles and 31 draws (limits 155,000); the whole opening at most 386,264 triangles and 53 draws.
- **Hair further off:** people lost their hair and bobbles past about six metres and grew them back as the camera came up; `tools/fives/people/rehair.mjs` puts it right in `folk.bin`, and `fivesfolk.test` holds it.
- **Smaller things:** the two at the centre's doors are already out of them at the first frame (they came through the dark picture behind). The bare trees' twigs all end inside their picture (`twigs` in `tools/cage/atlas.py`): they were cut dead straight.
- **The light (the owner, 1 January: no golden hour, the original was fine):** the opening's in plain daylight. KICK ABOUT never gets the golden or sunset sky now: if one's rolled it's `sunny` (`dayOf` in `js/fives/index.js`); night, rain and the rest still come up by chance. Films: `SKY=sunny`.
- **Somebody in the bottom half all the way (1 January, later):** the two bits that were nothing but grass. From the centre's doors to the sign there's a path over the grass now (`DOORWALK` in `arrive.js`, laid by `place.mjs`), the camera's down at 2.5 m and nearer it, and it passes two with kit bags, a kid on a scooter (`scoot` in `THINGS`), somebody off home waving, a couple with a coffee each, somebody late, two kids with the boots, somebody on their phone and two stood talking by the sign. Before the skatepark: five with kit, a couple with coffees. `flight.test` holds it to a third of a second at most with nobody. Same length, same pace.
- **Shadows with no car:** two causes. The bays ours use had the parked cars' shadows baked in (see `AWAY` above; `outplay.test`). And the ground's own proper cars lost their bodies, from 11.6 s on, leaving glass and a shadow: one further off than 32 m, but earlier on the way in than a nearer one out of the picture, was in neither list (`choose` in `motors.js`; `fivesopening.test`, `missed`).
- **The corner by the sign** (`RIGHT` in `tools/cage/wayin.mjs`): its kerb runs into the road's own now, paved up to it. There was a strip of tarmac between the two kerbs, and the crossing's bobbly slab lay half in it.
- **Hands in the close-ups:** relaxed, closing towards the little finger (`atEase` in `js/fives/anim.js`), and whoever a close-up's of gets their full body: people behind the camera were counted as the two nearest (`levels` in `view.js`).
- **Whoever takes this in:** build the ground again (`node tools/cage/build.mjs`), don't merge the built files.
