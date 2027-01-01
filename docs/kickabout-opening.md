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
- **The way in** (`js/fives/flight.js`, 33.9 s, one move, no cut): the sports centre's doors, round past the trees to the WATERSIDE FARM sign as a red car turns in, along the centre's white side, down the car park, the cafe and its queue, the huts, the skatepark, over the walkway and its fence at halfway, down to the two passing. Then the six cuts as they were.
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

### For the others
- LOOK: `js/fives/index.js` match camera sees 1300 m now, not 160 (the far trees and hills were cut off).
- Nothing loads any more: `js/levels/groundout.js`, `assets/cage/out.bin`, `tools/cage/out.mjs` (the old lane), `assets/fives/warmup.bin`, `tools/fives/warmup.py`. Left where they are, to go when it's tidied up.
