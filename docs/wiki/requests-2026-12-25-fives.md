# 5-A-SIDE: SLOW IT DOWN AND MAKE IT PLAY LIKE FIFA (the owner's brief, 2026-12-25, word for word)

Keep the structure (pitch, rules, cards, modes, screens). Rework how it plays. Main files: js/fives/sim.js, index.js, hud.js, net.js, anim.js. Follow CLAUDE.md.

WHAT'S WRONG (60 bot matches on DECENT)
- Possession changes sides 25 times a minute
- Median time on the ball is 0.37s, and only 61% of passes arrive
- Everyone jogs at about 5 m/s and hits full speed almost instantly
- Bots pass the moment they receive it
- Holding PASS turns it into a through ball or lob, not a harder pass. TACKLE has no hold at all

1. PACE (man, top)
- Top speed 3.9 + PAC x 0.024 m/s. Jog is 62% of that, sprint 100%, tired sprint 80%
- Speeding up 9 m/s², braking 14 (now 19 for both). Keepers 17
- Sharp turns at a sprint cost speed. Sprinting is a choice, not the default

2. LOCK ONTO THE BALL
- Dribbling: close touches at a jog, longer touches at a sprint, slowing slightly between touches so a defender can catch up
- Loose ball within 4m and my stick roughly towards it: bend my run to where the ball WILL be. Never fight a stick pulled away
- My pick-up reach: 0.9m (now 0.64)
- A pass meant for me: I move to meet it and cushion it. Pressing PASS or SHOOT early still plays it first time
- Off the ball and close to it, players face the ball and side-step. anim.js already side-steps at low speed, so use that
- Auto-switch waits at least 0.6s before changing again, and never while I'm holding a button. Show a marker on who's next

3. TAP OR HOLD (under 0.18s is a tap; holding fills a power ring on that button)
- PASS tap: short, to feet, nearest mate where I'm aiming
- PASS hold: longer and harder along the floor. More power picks a mate further away. Highlight who it's going to
- Slide up while holding PASS: lob. Double tap: through ball. Keep the controller's through-ball button
- SHOOT tap: placed, low, accurate, about 11 m/s. SHOOT hold: up to full power, less accurate, over the bar if overheld
- TACKLE tap: quick standing tackle, short reach, low risk
- TACKLE hold: square up to the dribbler and stay goal-side. Let go to lunge: longer reach and harder with more power, but a miss leaves me on the floor, and from behind it's a foul
- PASS still switches player when we don't have the ball
- Tackle is sent as on/off now. Make it seconds held, like pass and shoot, in index.js input(), sim.js clean() and net.js pack/unpack

4. BOTS ON THE BALL (onBall)
- Settle for 0.6 to 1.5s before deciding, unless an opponent is within 1.1m or there's a clear chance within 7m
- Raise the dribble score base from 0.30 to 0.44. Cut the pass error multiplier from 0.5 to 0.28
- Only pass down lanes with 1.1m of room. In their own half, prefer short, safe passes over forward ones
- Sprint with the ball only on a real break (one defender or fewer ahead)
- Shoot from inside 10.5m (now 12.5)

5. BOTS OFF THE BALL (think)
- One player presses. One covers behind him, goal-side. The other two mark or hold shape. Never two chasing the ball
- The presser mostly contains at about 1.7m and steps in now and then. Only tackle once the dribbler has had it 0.5s, about 45% as often as now
- Attacking: give a short option, a wide option and a safe one behind. Hold a spot 1.6 to 3s before moving. About 1 in 4 moves is a proper run
- Bots cut out passes from 0.42m (now 0.64). The intended receiver gets 1.05m
- After losing it, the nearest man delays and the rest jog back into shape. After winning it, keep it for a pass or two unless a break is on

6. KEEPERS
- Slower play means fewer shots, so ease them a little. My trial used a base save chance of 0.90 (now 1.12), minus 0.014 per m/s of shot speed over 9 and 0.18 per metre of reach
- Usually throw it short to a free man

TARGETS (average of 60 bot matches on DECENT)
- Possession changes: 10 a minute or fewer (trial got 8.8)
- Median time on the ball: 0.8s or more (trial 0.80)
- Passes completed: 78 to 85% (trial 80%)
- Goals: 4 to 7 in a 4-minute match (trial 5.8)
- End-to-end swings: under 3.5 a minute (now 5.3). My trial only got to 5.1, so section 5's last point needs real work
- Harder bots should be better at positioning and decisions, not just faster

DON'T BREAK
- Same seed gives the same match, snapshots stay under 400 bytes, multiplayer stays in sync
- Feet stay planted at the new speeds, and hand and body rules still apply
- No lag on entry. Nothing on the HUD overlaps or covers the middle of the screen

ORDER: 1, then 4 to 6, measure, then 2 and 3. Run FV=play on the fivesim test after each step. Then play a match on a 390x844 touch screen and tell me the before and after numbers, and anything that still feels off.

## Before (measured by us, `node tests/lib/fivesplay.mjs 60 1`, live 2.31.502)
Changes 25.4 a minute, median 0.35 s on the ball, 63% of passes completed, 6.1 goals a match, 5.5 swings a minute, 29.8 shots, 15.6 saves, average 4.0 m/s, over 5 m/s 30% of the time. (The same as the owner's own numbers, near enough: 25, 0.37, 61%, 5.3.)

## After (2.31.507, `node tests/lib/fivesplay.mjs 60 1 424242`, DECENT)
Changes 9.2 a minute, median 1.35 s on the ball, 83% of passes completed, 6.2 goals a match, 3.4 swings a minute, 18.5 shots, 5.8 saves, average 2.6 m/s, over 5 m/s 6% of the time.
A sensible person (`tests/lib/fivesperson.mjs`, 48 matches): DECENT 4.4-3.0, won 67%; SEMI-PRO and TOP about 3-3.4, won about 40%; SUNDAY 6.9-1.7. Their clear shots on DECENT: a tap 45, 39 and 33 in 100 from 4 to 6, 6 to 8 and 8 to 11 m.
A person's tapped shot is 0.17 easier to let in than the brief's keeper numbers say: with those alone three in four were saved. Bots' skills halved (34 a match looked silly).
Played by real touches at 390x844 (a script): 2-2, 27 passes, 5 tackles, 5 shots. It turned up a hole: the bots held a middle block and left whoever stood still with the ball at their own end alone all match. They come out after two seconds now.

## Later the same day (word for word)

- [x] (2.31.509) "You shouldn't be able to tackle the ball off the goalkeeper there should be a slight force field around him holding it in the box." The tackle was blocked already: he threw it straight to whoever stood in front of him, 120 times in 120. Nobody from the other side gets within 1.8 m now, or touches the throw as it leaves (`fences()`, js/fives/sim.js).
- [x] (2.31.509) "Also when someone scores kickoff should spawn people in their own half again in position": all ten are put in their places at once, and the picture cuts to it (`toSet()`; view.js).
- [x] (2.31.509) "Also people can't run Into the other half at kickoff their should be an invisible barrier for each team": until it's been played (`fences()`).
- With no free balls off keepers and nobody caught out at kick-offs, a sensible person's DECENT match fell from 4.4-3.1 to 3.5-3.1, so a person's shots go in a bit more often: 3.9-3.1, 58% won.
- [x] (2.31.510) "It also seems impossible to dribble past the ai team at the moment so this should be made slightly easier so they don't follow you exactly all the time." One against one on DECENT, running round a man flat out got past him 4 times in 100, now 41 to 49; a feint and a sprint 7, now 32; walking straight at him still loses it. The ball's taken off somebody who always runs at them 5.6 times a match, was 13.8. A sensible person wins 69% on DECENT, 50% on SEMI-PRO, 33% on RONNIE'S ON FIRE.
- [x] (2.31.511) "Make pitch slightly bigger too": 18 by 28 m -> 20 by 31. On it, DECENT: 5.3 goals a match, 79% of passes, 9.6 changes of side a minute; a sensible person wins 65 to 75%.
