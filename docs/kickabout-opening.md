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
