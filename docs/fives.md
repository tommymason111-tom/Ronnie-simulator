# KICK ABOUT (mode `fives`, place `cage`): the design

The owner, 2026-12-24: "add a 5 a side game that is possible to play thats detailed, think of 30 things to add to this game mode and add them all, make it so it runs smoothly, keep testing until it works smoothly with no lag on entry and no crashing. **The main one is no lag on entry.**"

**Six a side since 2026-12-31** (`docs/kickabout.md` is that brief): twelve people from the squad on a pitch 42 by 68 m (since 2027-01-01; 28 by 44 before), floodlit, by the estuary. On an upright phone the pitch runs UP the screen: you attack upwards, the camera's high behind the play. Your thumbs do everything: a stick on the left, PASS and SHOOT on the right. One person plays with eleven bots, or up to twelve real people share the two sides and bots fill the gaps (more than twelve: the rest are the crowd, on next: winner stays on).

## The thirty
1. **THE CAGE**: a new place made for this: 3G turf with worn goalmouths, kickboards, mesh fence, floodlights, dugouts, a tea hut, the estuary and its lights behind.
2. **A real ball**: it rolls and bounces as it does on 3G, bends and dips with the spin the foot gave it, comes back off the boards, rattles the post and the bar.
3. **Real passing**: a tap finds the nearest mate you're pointing at, a hold goes harder along the floor to one further off, slid up it's a lob, two taps put it in behind; one-touch if you press before it arrives.
4. **Shooting**: hold for power (too long goes over the fence), aim with the stick, bend it by steering as you let go; volleys and headers off a cross.
5. **Skills**: step-over, drag-back, roulette, and the nutmeg (MEGS!): a double tap of SPRINT with a direction.
6. **Tackles**: a tap's a foot in, held a bit longer it's a slide, that goes by itself; a shoulder barge. It takes the ball off them, and whoever's caught stumbles or goes over properly (the ragdoll).
7. **Keepers who dive**: they set themselves as it's struck, come off the line, tip it over, parry, hold it, throw it out. RUSH KEEPER as an option.
8. **You're the nearest one**: on your own you switch to whoever's best placed, by itself or with a tap; in a room you stay yourself. Your keeper once they've got it, till it's gone; never to save one.
9. **Mates who play**: bots make runs, mark, press, cover, and shout for it. A person with the ball is read a moment late, a sharp turn close to a bot leaves him standing, and so does going in and missing (`track()` in sim.js; `lag`, `foot`, `back`, `nick` in data.js LEVELS), so people can be dribbled past. Four levels: SUNDAY LEAGUE, DECENT, SEMI-PRO, RONNIE'S ON FIRE.
10. **Player cards**: PAC SHO PAS DRI DEF and **EAT**, an overall and a joke for all sixteen; how each really plays follows from them.
11. **Pick your six**: captains choose in turn with the cards up, or one tap for SORT IT OUT.
12. **Signature moves**: one each, off a meter filled by playing well (Ronnie BELLY BLOCK, Noah TRY TIME straight through people, Joe THE WORM, Tommy MY BALL...). Clothed slapstick only.
13. **Mid-match scran**: a pie, a burger or a can is lobbed over the fence now and then. Eat it: a harder shot, slower legs for a bit.
14. **Legs go**: sprinting tires you; half-time oranges (and pies) bring it back.
15. **Fouls**: free kicks with a wall, penalties, a yellow for the daft ones, two minutes in the SIN BIN with a pie.
16. **The ref**: one of the squad who isn't playing, with a whistle and a bad attitude.
17. **Kick-ins, corners, goal throws and kick-off**, all quick: nobody waits more than two seconds.
18. **Goal celebrations**: your own emote where you scored, mates piling in.
19. **Replays**: every goal again in slow motion from two cameras, skippable.
20. **Commentary**: the narrator calls it (pre-made clips only): goals, misses, megs, saves, howlers, full time.
21. **The crowd**: whoever's not playing stands at the fence: groans, cheers, a drum, claps in time. No real songs.
22. **Weather and light**: dusk, night and rain. Wet turf is quicker and people slip.
23. ~~Daft moments~~: taken out in 2.31.505 (the owner: "I also want things removed that impact the game like the dogs coming on and the lights going out"). No dogs, lights, big heads, or anyone off fetching the ball; SCRAN's off unless it's picked.
24. **Penalty shoot-out** when it's level, with its own camera: swipe to place it, swipe to dive.
25. **Golden goal**, NEXT GOAL WINS in the last minute if you're level, and time added on.
26. **THE RONNIE CUP**: on your own, a knockout of eight sides of the squad with silly names, a bracket and a cup to lift.
27. **Full time**: the score, the scorers, everybody's rating out of ten, and MAN OF THE MATCH.
28. **Numbers that last**: goals, assists, megs, saves, wins, kept against your username, with a KICK ABOUT board on SCORES and trophies for it.
29. **Room options**: 2, 4 or 6 minutes, bots' level, rush keepers, scran, daft moments, weather, and sides: SHUFFLE, KEEP or PICK.
30. **A controller**: a PS5 (or any) pad by Bluetooth: sticks to run and aim, X pass, O shoot, square tackle, R2 sprint, triangle through ball, with the buttons shown on the screen when one's there. Built so other modes can use it later.

### Where each of the 30 is
Looked at one by one when it was FIVE a side (2026-12-24, live from 2.31.499; *new* = built that round): the counts in this table are that game's, on the smaller pitch. Six a side's are under *How it should play*. *A match* is the average over 80 four-minute matches of bots played in Node (no browser); *seen* is one six-minute match in the real game at 390x844, run fast, with what was drawn, said and heard counted. **29 done, 1 part, none missing.**

| # | What | Where | How it's known |
|---|---|---|---|
| 1 | The cage | DONE | `fives.test.mjs` plays in it, `fivesview.test.mjs` looks at it; the scoreboard and floodlights work off the match |
| 2 | A real ball | DONE | off the post 2.1 a match, the boards 5.7; spin takes it 0.23 m across in 0.67 s |
| 3 | Real passing | DONE | 229 a match, 11 of them lobs; tap, through ball, lob and one-touch all from the one button; PAS on the card counts (new: 90s and 40s used to pass the same) |
| 4 | Shooting | DONE | 31 a match, 2.3 of them headers, 5.8 goals; wide or over 1.5 and out over the fence 0.8 (new: it was 0.03 and 0); held too long, yours goes over too (`FV=fence`) |
| 5 | Skills | DONE | step-over, drag-back and roulette by the way the stick's pushed (new, `FV=skills`), 33 a match and 2.8 nutmegs; each drawn as itself from 2.31.500 (looked at side by side: a foot over it, the sole on it with their arms out, a turn round it) |
| 6 | Tackles | PART | 25 a match, a barge 1.5, slides that give fouls away. They go over in played moves (forwards, backwards, a flop), not the physics ragdoll the list says |
| 7 | Keepers | DONE | 19 saves a match: caught 8.8, parried 8.6, tipped over 0.7, belly 0.7; RUSH KEEPERS has them off their line |
| 8 | You're the nearest one | DONE | you're who the pass goes to, and SWITCH gives you another (`fivesgoal.test.mjs`); in a room you stay yourself (`fivesroom.test.mjs`) |
| 9 | Mates who play | DONE | they shout for it (new: HERE!, THROUGH!, SQUARE IT!, MAN ON!, over their heads and out loud, `FV=shout`, `fivesgoal.test.mjs`); RONNIE'S ON FIRE beat SUNDAY LEAGUE 16 out of 16 |
| 10 | Player cards | DONE | sixteen of them; pace, shot, passing and tackling each measured, 90 against 40 (`FV=cards`) |
| 11 | Pick your six | DONE | captains in turn on your own, and in a room (new: two people, a pick each, everybody watching, `fivesdraft.test.mjs`); SORT IT OUT / SHUFFLE |
| 12 | Signature moves | DONE | all sixteen people's go off (about 21 a match, eleven kinds). what they hold is drawn from 2.31.501, checked for each move that holds something (`fivesview.test.mjs`) |
| 13 | Scran | DONE | 6.8 a match come over, 6.5 are eaten; seen on the pitch and in the hand; a pie: shot 22.9 to 27.0 m/s, legs 6.75 to 6.07 |
| 14 | Legs go | DONE | 6.75 m/s fresh, 5.33 spent; half time gives back 0.6 of it |
| 15 | Fouls | DONE | 6.8 a match, a penalty 0.7, cards 1.4, the bin 0.2 with its crate and pie; the wall stands till it's taken (new: it was there 10 times in 37, now 37, `FV=wall`) |
| 16 | The ref | DONE | one of the squad who isn't playing, by the touchline with a whistle and a card (`js/fives/crowd.js`); 16 whistles a match |
| 17 | Restarts, all quick | DONE | seconds, middle and worst: kick-off 1.2 / 2.0, free kick 1.1 / 2.9, corner 1.4 / 1.9, goal throw 1.5 / 1.9, kick-in 1.1 / 1.9; over two seconds twice in 1394 (new: kick-offs were 1.7 / 2.7). A penalty has its walk-up: 2.1 / 2.9. After a card it waits while the ref shows it: 2.1 / 2.7. `FV=restart` |
| 18 | Celebrations | DONE | the scorer's own one, mates round them; seen for 1.8 s before the replay (new: the replay used to cover it) |
| 19 | Replays | DONE | two cameras, a tap gets on with it, then straight to the kick-off (new, `fivesgoal.test.mjs`); together in a room, with 10 in shirts and 3 watching (`fivesfakes.test.mjs`) |
| 20 | Commentary | DONE | 67 lines, every one has its clip and every kind is said; the cup's two endings no longer mixed up |
| 21 | The crowd | DONE | groans, cheers, drum and claps heard in the match; no songs |
| 22 | Weather and light | DONE | wet, the ball runs 12.7 m where it runs 12.0 dry, and they slip 8.9 times a match, never in the dry; dusk and night on the sides screen |
| 23 | Daft moments | DONE | dogs, the lights and BIG HEADS seen in the match; over the fence, one of them goes for it and comes back (new, `FV=fence`); the jog off and back is drawn from 2.31.500 (`fivesview.test.mjs`) |
| 24 | Shoot-out | DONE | `FV=pens`, the swipes in `fivesui.test.mjs` |
| 25 | Golden goal, added time | DONE | one match in five goes to NEXT GOAL WINS, one in eleven to penalties |
| 26 | The Ronnie Cup | DONE | won, lost and lifted (`fivescup.test.mjs`) |
| 27 | Full time | DONE | `fivesui.test.mjs`: scorers and minutes, ratings, MAN OF THE MATCH; NEW SIDES works again |
| 28 | Numbers that last | DONE | goals, assists, megs, saves and wins kept, six trophies; the board on SCORES has its server half up from 2026-12-24, 19:21 UTC |
| 29 | Room options | DONE | all of them, host's word (`fivesroom.test.mjs`); winners stay on and whoever watched is on next (`fivesfakes.test.mjs`) |
| 30 | A controller | DONE | `fivespad.test.mjs`, with pretend ones. Nobody's held a real pad to it yet |

## How it's built
| File | What | Whose half |
|---|---|---|
| `js/fives/sim.js` | THE MATCH: pitch, ball, twelve players (`SIDE`, `MEN` in `data.js`: never write a 5, 6, 10 or 12 for them), rules, bots, keepers, set pieces, cards, shoot-out. Plain JavaScript, no three.js, no DOM, no clock of its own, its own seeded random numbers: runs in Node | A |
| `js/fives/data.js` | The cards, signature moves, side names, bots' levels, options | A |
| `js/fives/net.js` | Who runs it (the host), what's sent, guessing ahead on a joiner, taking over when the host goes | A |
| `js/fives/cup.js` | The Ronnie Cup's bracket and results | A |
| `js/levels/cage.js` | The place | B |
| `js/fives/view.js` | Everybody and the ball drawn from the match's state: running, kicking, diving, falling over, celebrations, replays, the cameras | B |
| `js/fives/chase.js` | Where the camera is in play, only sums: it follows the ball by its speed as well as its place, tips up after one gone right up, and goes out behind the goal when play's there (`cage.eye` makes that end see-through). `node tests/lib/fivescam.mjs` measures it; `tests/fivescam.test.mjs` | B |
| `js/fives/hud.js`, `css/fives.css` | Score, clock, buttons, cards, pick screen, full time | B |
| `js/fives/pad.js` | Controllers (Gamepad API), and which buttons to show | B |
| `js/fives/index.js` | The mode itself: `start`, `update(dt)`, `dispose`, wired into `js/modes.js` as Boss Fight is (`grep -n "'boss'" js/*.js`) | B |

### The match's contract (both halves build to this; changing it means telling the other)
Metres and seconds. The pitch (`PITCH`): x across, -14 to 14; z along, -22 to 22; y up; a goal 4.2 m wide and 2 high. Side 0 attacks -z, side 1 +z. The view turns the camera round for side 1, so everybody attacks up their own screen.
```js
import { Match } from './sim.js';
const m = new Match({ seed, sides: [[ids x6], [ids x6]], opts });   // ids: the squad's; index 0 of each side is the keeper
m.step(dt, inputs);        // dt fixed at 1/60. inputs: Map(slot 0..11 -> {mx, mz, sprint, pass, shoot, tackle, skill, sig, lob, thr}); mx,mz -1..1 in pitch metres' directions; pass/shoot/tackle: seconds held, let go = the press ends; lob, thr: what kind of pass goes with it; no entry = a bot
m.phase;                   // 'kickoff' | 'play' | 'goal' | 'set' | 'half' | 'pens' | 'full'
m.score, m.clock, m.half, m.ball {x,y,z, vx,vy,vz, wx,wy,wz (its real spin, rad/s), owner}
m.kickAt(slot, I)          // the same for a person's keeper with it and SHOOT, his big kick
m.aimAt(slot, I)           // the slot of the mate PASS would go to if it were let go now, held I.pass seconds and pushed that way, or -1: the same choice the pass makes. Changes nothing, uses no random numbers
m.men[slot] {id, side, keeper, x,z, vx,vz, face, act, t, stam, meter, scran, down, out}
   // and what's about to happen to him, or just has, or null (in: seconds till it does; below 0, since; poses() makes them, and they're in the snapshot):
   //   strike {in, x,y,z, foot 'L'|'R'|'H', hard 0..1, dx,dz}   where the ball will be as he strikes it, and which way it's going
   //   save   {in, x,y,z, hands 1|2, end 'catch'|'parry'|'miss'}   where his hands meet it, or would have
   //   touch  {in, x,z, foot}   his next touch of it on the run
   // act: 'run' 'kick' 'pass' 'header' 'slide' 'barge' 'dive' 'hold' 'throw' 'fall' 'up' 'skill' 'sig' 'eat' 'cheer' 'stumble' (tackled, still up, can't play it); t: seconds into it
m.events                   // [{t, k, ...}] since last step: 'goal' 'shot' 'save' 'post' 'pass' (kind: '' 'one' 'through' 'cross' 'corner') 'heavy' (a bad first touch) 'meg' 'tackle' 'foul' 'card' 'out' 'whistle' 'half' 'full' 'scran' 'daft' 'sig'
   // 'tackle': {slot: who won it, on: who had it, how: 'poke' (a foot in) | 'slide', end: 'stumble' | 'fall' | ''}: what's become of whoever had it
m.snap() -> Uint8Array;  m.load(bytes)      // everything needed to carry on from there: at most 400 bytes (373)
```
**A kick isn't at once.** `passTo()` and `shoot()` pick where the ball will be met and `wind()` swings the foot: a tap 0.08 s, a full one 0.22, up to 0.46 for a header or a volley that has to come to him. Till then it's `m.go`, he's still got it (`busy()`), and it can be taken off him; `boot()` sends it, and that's when 'shot' or 'pass' is said. A keeper's throw is at once. Anything that calls `passTo` or `shoot` itself then runs `while (m.go) m.winding(1 / 60)`. `node tests/lib/fivescon.mjs` measures it all: 531 kicks, two of them more than 0.45 m from where it said.

The same seed and inputs give the same match, on any machine.

## How it should play (the owner's brief, 2026-12-25: `docs/wiki/requests-2026-12-25-fives.md`)
Like FIFA: slower, passed about, one man pressing. `node tests/lib/fivesplay.mjs [matches=60] [level=1] [seed=1]` measures it, no page. On DECENT, on seeds it wasn't tuned on too. Everything here is SIMULATED: bots, and stand-ins for a person, in Node.
| What | Target | Now, at 42 x 68 (60 matches) |
|---|---|---|
| The ball changes sides | 10 a minute or fewer | 8.7 |
| Middle time on the ball | 0.8 s or more | 1.12 |
| Passes that get there | 78 to 85% | 81 to 82% |
| Goals a match | 5 to 8 | 5.8 (320 matches) |
| End to end | under 3.5 a minute | 2.5 |
| A person's ordinary shot (5 to 17 m, nobody near, a middling press at a corner) | 40 to 50% in | 49% (46% saved, 4% off) |

And a match has 15 shots, 3.5 saves, 2.4 crosses, 0.3 corners, 2.3 one-twos, 11 balls in behind, 6.1 tackles won, 2.3 heavy first touches.

**How the room's used** (the pitch went from 28 x 44 to 42 x 68 m on 2027-01-01, the owner: "It should be more like B"). `node tests/lib/fivesroomy.mjs [matches=40] [level=1]`, 60 matches on DECENT:
| What | Got |
|---|---|
| Passes of 15 to 25 m | 15 a match, 85% arrive (under 8 m: 40 and 82%; 8 to 15: 43 and 82%; over 25: 2.5 and 72%) |
| Switched right across, 16 m or more | 7 a match, 87% arrive |
| Shots from under 8 m, 8 to 13, 13 to 18, further | 26, 30, 24, 20% of them; of the goals, 44, 31, 17, 9% |
| Shots from the left, the middle, the right | 30, 37, 33% |
| Stood still for over 3 s | never |
| Flat out for over 8 s | under 0.05% of the time, 8.5 s the longest |
| The two sides | 925 goals to 934, 162 wins to 144 (320 matches) |
| The whole pitch flat out, from a standing start | 8.5 s the quickest, 9 the middle one, 10.3 the slowest; with the ball 9.7 to 11.8. About half their puff's gone |

What had to change with it, all in `sim.js`: `LEGS` (a sprint's 7 to 8 m/s, a jog about 4), `PASS`, `BIG`, `RANGE`, the places in `spot()`, `LONG` (how much they like a long ball to somebody with room), and how soon bots see what you've done (`lag` in `LEVELS`): at these speeds a third of a second late was a stride and a half, and nine in ten got round them. `BY` in `guard()` has them drop off somebody running at them instead of stepping in and being left. A man's speed goes in the snapshot in tenths (it was twelfths: that stopped at 10.6 m/s).

**The sides fill the pitch** (2026-12-31; they used to bunch up). `node tests/lib/fivesspace.mjs [matches=24] [level=1]`, held by `FV=space`. Keepers left out, DECENT:
| What | Before | Spread out, 28 x 44 | Now, 42 x 68 |
|---|---|---|---|
| The nearest mate, on average | 4.8 m | 6.1 m | 8.9 m |
| A side has two within 3 m (passing each other counts) | 69% of the time | 31% | 16% |
| Two that have stood that near over 1.5 s | 34% | 7% | 3% |
| People within 4 m of the ball | 3.1 | 2.6 | 1.8 |
| Five or more there | 20% | 6% | 0.6% |
| Width with it, without it | 13.9 m, 12.4 m | 17.1 m, 14.5 m | 24.4 m, 21.0 m |

How: `spot()` puts them wider and further from the ball, `apart()` moves anybody off who's within `APART` metres of a mate, and a marker whose man's a long way from goal keeps partly to his own place (`HOLDS`). What's left is mostly runs across each other and the last few metres in front of goal, where they're meant to be together.

Where each is done, all in `js/fives/sim.js`:
- **Pace:** `LEGS`, `top()`, and the legs in `man()` (a jog unless there's a reason, pulling up in time, sharp turns cost).
- **The ball:** `BALL` (rolling, sliding, air, the bounce), `SPIN`, `MAG` (how hard spin bends it). `air()` and `rub()` are the only two places it's slowed or bent; `ahead()` says where it'll be, `solve()` works back from where it's to go, so passes, keepers and bots all use the same ball. Curl comes from the stick as it's let go, dip from hitting it hard, slice from being rushed.
- **A first touch** (`control()`): how hard it came, and DRI and PAS on his card. A heavy one runs on in front of him and says 'heavy'.
- **Shielding** (`shield()`): with somebody at his side the ball goes on the other foot; never with them square in front of him, and less so from a person than from a bot: without that a tapped TACKLE never won it.
- **The back line** (`lineOf()`, `m.ln`): the back two step up and drop off together.
- **Going forward:** one-twos (`giveAndGo()`), balls in behind, switches in the air, crosses and corners for whoever's arriving, all in `onBall()`; the wide ones' places are in `spot()`.
- **Whose ball it is:** `hold()` keeps who's had it, how long, how many passes, and whether a break is on (one or nobody left ahead of it). Five times a second it hands out jobs.
- **With it:** `keep()` gives a short option, a wide one and a safe one behind (`spot()` is where); `offer()` has them stand there 1.6 to 3 s, then move, one move in four a proper run. `onBall()` looks round first (`settle()`), looks after it for a pass and in its own half, and picks between a pass, a shot (`chance()`) and carrying it (`carry()`: flat out only on a break).
- **Within reach:** a header or a first-time kick only starts on a ball they'll be next to (`meeting()`, `KICK.REACH`, 0.6 m), and goes from exactly where `man.strike` said. One header in four used to go off somebody over 0.7 m away. Held by `FV=reach`.
- **The stick** goes by the picture: `input()` in `index.js` reads `view.up` every frame (up the screen, on whichever camera). OPTIONS, CAMERA (wide screens only): TV or BEHIND, this phone's own (`rs_fives_cam`), never the room's. Held by `fivesui.test.mjs` `ONLY=stick`.
- **Before the kick-off** the opening holds the match: `kickOff()` in `index.js` hands over to `js/fives/opening.js` (KICK ABOUT 4's, on `claude/kickabout-opening` till the branches are put together), which doesn't step it till everybody in the room's done, 15 s at the most.
- **Without it:** `chase()` picks one to press, one to cover, two to mark, and changes its mind only for somebody clearly better placed; a person on the move near the ball is the presser. `guard()` and `with()` keep them goal-side at their man's speed, and no further up than a middle block.
- **A kick-off** (`KICKOFF`, `m.shy`, `m.ko`, `standOff()`, `leave()`, `berth()`, `edge()`; the owner, 2027-01-01: nobody can come and take it off you): till whoever's taking it has played it (a pass, a shot, or carried out of the centre circle, `PITCH.CIRCLE`, 6 m) nobody of the other side, computer or person, comes in the circle, tackles or does their move, and the clock waits (sent-off time and meters too). A person's stopped at the edge the way they'd pull up anywhere. There's no time limit, except with somebody else in the match or the room (`m.party`, `net.js`): 12 s, then it's passed back for them by the host's match. Computers play it inside a second, and so does whoever stands in for somebody who leaves. Once it's played the other side comes at a jog and nobody goes in till somebody's had it 1.5 s; then it's football. Over sooner if it's lost, shot, or 6 m into their half. Bots who kicked off knock it about for a second first, and there's no break for three (that's what keeps the levels where they were set). It goes to a joiner in the spare bits of the set's side (`snap()`). With a person in it goals and passes are as they were. Bots against bots score one fewer (one kick-off in five used to be a goal inside 10 s, now one in eleven); straight from one, the best a person could do went from 23 in 100 to 18. `FV=kick`
- **Keepers:** set as the foot goes back, they read where it's going with an error that shrinks as it comes (`foresee()`, `m.rx`), and dive to be there when it is. `judge()` settles it once, by `odds()`: how far, how hard, how soon, how good he is, and `saves()` keeps to it. Close in there's less time, so it's likelier in. Throws are short, to whoever's free.
- **Harder levels** (`LEVELS` in `data.js`) read more and stand better (`see`, `late`, `look`, `off`, `step`); their legs are within 7% of each other.

### A person's side of it
What the buttons do (`HOLD` in `sim.js` has the times; under 0.18 s is a tap, and for TACKLE 0.3). It goes by the way the stick was pushed while the button was held, so both thumbs can come off at once.
| | Tap | Held |
|---|---|---|
| PASS | to feet, the nearest one you're aiming at; it locks on to him | harder along the floor, to one further off; slid up, a lob over heads; two taps, in behind the same one (the second catches his foot on its way, or the ball if it's only just gone: `through()` in `net.js`) |
| SHOOT | placed, low, 12 m/s | up to about 32 m/s, wilder with it; past `HOLD.over`, over the bar |
| TACKLE | a foot in, from 2 m off or nearer; won, it's yours and they stumble (one in five goes over) | the ring's full at 0.3 s and it says SLIDE: they close in and slide by themselves once they're near enough. Won, they get up with it and the other one's on the floor. It can miss, and from behind (they wait till it's been held 1 s) it's a foul. Let go with nobody near enough, nothing |

- **A pass locks on** (`PASS`; `m.lock`: 1 to somebody, 2 in behind). `passTo()` works out where he'll be with the ball's own slowing down (`hit()`, `roll()`), next to no error, curled a touch round a man in the lane; `lean()` bends it on to him, never over 0.6 of a degree a step; `feet()` and `meet()` run him on to it whatever the stick's doing (it leans him a little), a lob to where it comes down; `control()` gives him 1.35 m of reach and 0.4 s before it can be nicked. A man stood in the lane still cuts it out. The bots' own passes don't lock.
- **Tackles** (`TACKLE`): `press()` reads the buttons, `mate()` picks who, `tackle()` and `poking()` are the foot in (a bot's lands a tenth of a second after it starts), `ripe()` says when a slide goes, `lunge()` and `sliding()` do it. `took()` gives the ball to whoever won it, picks the stumble or the fall by how hard it was, and keeps the loser off it for a second. What's said about it is `TACKLED` in `index.js`, up top.
- **The rings** (`view.js` `mark`): a bold gold one, edged dark, round who you are; the very same one, a fifth of it there, round who SWITCH would make you (never in a room, or while it's yours). Every ring's in the one drawing, with how thick and how faint it is on each (`aK`). The filled spot is who a held pass is going to.
- **Your keeper** (`inHand()`, `HANDS`, `BIG`; who you are: `best()`, `inGoal` in `index.js`): on your own you're them from the moment they've got it in play, or it's their goal throw, till it's gone; never while a shot's on its way, and SWITCH never gives you them. The stick walks them about inside their own area (the line on the grass), PASS throws it (tap, hold, lob, two taps, as anybody's; the button says THROW), SHOOT kicks it 16 to 23 m up the pitch for whoever's furthest up, or furthest the way you push (KICK). Five seconds of nothing and it goes by itself to whoever's free. Whatever was held as they caught it is forgotten, and so is a press in the first 0.2 s: that was meant for whoever you were. The other side are kept off (`KEEP`). In a room nobody becomes the keeper, but whoever's wearing that shirt has all of this.
- A bot mate lets a pass that's for somebody else run by him (`control()`), so whoever's lit up gets it.
- **Without the ball** (`feet()`): pushed roughly at a loose ball within 4 m, or one meant for them, the run's bent to where it will be; pushed away, never. Anybody near it and not sprinting faces it and side-steps (`m.eyes`). A person's reach is 0.9 m for a loose one, 0.34 for a pass between two of theirs.
- **With it** (`TOUCH`): a touch every 0.68 s, 0.6 m out at a jog, 0.9 at a sprint, slowing up to a tenth in between. The match gives the ball the runner's own speed, and so does `drawBall()` in `view.js`: the camera goes by it, and every touch used to rock it.
- **Bots go at a person** more than at each other (`guard()`), till they're two up; SEMI-PRO and the top never let up. With a person within 2.6 m they move it on sooner (`pressed()`), and one a goal or two down pushes on (`behind()`): that's what keeps the scores where they were now that passes arrive.
- **Bots well up on a person take it easy** (`easy()`): three goals up or more, they stand off and knock it about before they go for goal.

**A person's whole match**, by stand-ins (`node tests/lib/fivesperson.mjs [matches] [levels] [kinds]`, held by `FV=person`). *tidy* only runs about and taps, passing to a mate who's free (nine passes in ten get there; it was 78%). *keen* holds TACKLE instead: 5.6-2.5, 97% (93% on the small pitch: sliding at everybody is too good on DECENT, and was before); *runner* never passes, only runs round people: 4.9-2.4, 90% (82% before):
| | Aim | Now, at 42 x 68 (96 to 192 matches) |
|---|---|---|
| tidy on DECENT | scores 4 to 6, wins 55 to 75% | 4.4-3.3, 67% |
| on SUNDAY LEAGUE | wins 75% or more | 5.5-3.0, 80% |
| on SEMI-PRO | about even | 4.0-3.9, won 50%, lost 48% |
| at the top | loses more than it wins | 2.9-4.2, won 27%, lost 69% |
| random thumbs on DECENT | let in 8 or fewer | 5.7 |

## The limits (they come before any extra)
Everything here is measured on an emulated iPhone, and is SIMULATED until the owner's phone says so.
- **Entry: no stop over 250 ms from PLAY to kick-off** on a machine as fast as the one the other limits use (scale it the way `tests/loadstops.test.mjs` does), and never one over half the pub's longest. PLAY to kick-off no longer than the pub's free roam.
- How: the place is a few merged shapes from one small atlas (**25 draws, 40 MB**; it was to be under 60k triangles, and since the bigger ground with a thousand people and real grass it's about 145k at its worst view: the whole match's limit below is the one that's kept), nothing from other places. People are the ones the lobby has already made wherever it can keep them; the rest come one at a time while the sides are being shown (the cards and the walk-out are what's on screen while things load, and they're real things to look at, not a spinner). Each material's shader made before it's first seen, one a frame. No 2D canvas bigger than 512. Nothing made for the first time in play: the first goal, replay, ragdoll and firework are warmed behind the walk-out.
- **In play:** under 500k triangles and 90 draws on a phone with all twelve and the crowd in (a computer's posed close-ups go to 580k), **500 MB at the loading peak, 380 settled**, nothing allocated each frame, and the match's own step under 1 ms.
- **Ten matches in a row** end with no more held than after the second.
- **Never crashes:** a player leaving, the host leaving (somebody else carries on from the last snapshot), a phone going to sleep and back, a turn of the phone, junk messages.
- Quality isn't what gives: the people are the squad's real models, their own faces and hands.
- HUD: the owner's rules (`CLAUDE.md`): nothing over the middle of an upright phone, nothing over anything else.

## Tests
`tests/fivesim.test.mjs` (Node only: 200 matches at every level, every rule happens, nobody and no ball ever out of the pitch or NaN, same seed same match, snapshot and carry on, junk inputs, passes that lock on (`FV=lock`), tackles that win it (`FV=tackle`), a kick-off that waits till it's been played (`FV=kick`; on the page, `fiveskick.test.mjs`), your keeper with it (`FV=keeper`; on the page, and the rings, `fivesgoal.test.mjs`), scores that look like football: 3 to 12 goals in 4 minutes), `tests/fives.test.mjs` (the real game on an upright phone: entry stops, memory, draws, a whole match with the bot playing, ten in a row, every option, HUD overlaps at 360x640, 390x664, 390x844, 430x932), `tests/fivesroom.test.mjs` (two real players and bots on the room server; the host leaves).
