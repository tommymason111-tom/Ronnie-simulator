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
