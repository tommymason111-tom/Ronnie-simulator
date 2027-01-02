# KICK ABOUT (was 5-A-SIDE): the owner's brief of 31 December 2026, and who builds what

**The owner's words (31 Dec, 18:12 UTC):** "I want you to use another computer or few to work on improving the football game. I want this now just called 'Kick About' now but is 6 a side instead of 5. So bigger pitch again. / I want you to update it using the video above to understand how a football game should run and get closer to something like fifa(fc 27)"

The video (a TikTok by a game developer; never commit it or frames of it) makes one point: blocky football looks wrong for twelve known reasons, and each has a name. They're the plan:

| # | Its name | What it says it fixes | Whose |
|---|---|---|---|
| 1 | Grass instancing | (Since 2027-01-01 it's astroturf.) A short pile, real only close up, that the ball sits in and boots press down | LOOK |
| 2 | Anisotropic shading | (Since 2027-01-01 it's astroturf: no mown bands.) Faint streaks from the brush, a seam every 4 m, yellow lines | LOOK |
| 3 | Contact shadows | "The ball finally touches the ground": a dark soft patch under ball and boots, no gap | LOOK |
| 4 | Motion matching | "Players actually run like humans": the next bit of real recorded movement that best fits how they're moving and where they're about to go, picked from a big set | MOVES |
| 5 | Foot locking | "No more ice-skating": a planted foot stays put | MOVES |
| 6 | Inverse kinematics | "Every foot adapts to the ground" (knee and hip worked out from it) | MOVES |
| 7 | Motion warping | "His foot connects perfectly with the ball": the swing's bent so the boot is AT the ball at the moment it goes (29 cm out becomes 0) | MOVES, from RULES' numbers |
| 8 | Impulse physics | "Every kick has weight and power": the ball's speed comes from the strike (up to ~100 km/h on a full pitch; ours to suit the size) | RULES |
| 9 | Magnus effect | "Watch that ball bend around the wall": spin bends it in the air, by the real sum | RULES |
| 10 | Predictive goalkeeping | "The keeper dives where the ball IS GOING": sets, reads the flight, times the dive, one hand or two | RULES decides, MOVES draws |
| 11 | Cloth simulation | "The net stretches, ripples and snaps back", the ball held in it | LOOK |
| 12 | Broadcast camera | "Suddenly you're watching Sunday night football": TV angles, a pan that leads the play, cuts for goals and restarts, boards and a crowd behind | LOOK |

"Closer to FC 27" is how it PLAYS and LOOKS: weight, first touches, passes with pace, players in shape, a TV picture. **Never** its name, logo, menus, fonts, sounds, players, kits, commentary, or any file of it or of any other game.

## Settled
- On screen it's **KICK ABOUT** everywhere 5-A-SIDE was (menus, lobby, boards, loading picture, how-to, trophies, tests' words). Files, saved settings, the mode's id (`fives`) and the place's (`cage`) stay.
- **Six a side**: a keeper and five. Twelve men, slots 0 to 11, side = slot < 6 ? 0 : 1, index 0 of each side the keeper. Starts 1-2-2-1 or better if you find better; the sides page still sets it by dragging.
- **The pitch: 42 x 68 m** since 2027-01-01 (the owner, shown 28 x 44 and 42 x 68: "It should be more like B"). Everybody reads `PITCH` in `js/fives/sim.js`, nobody types a number in: `W` 21 and `L` 34 (half of each), goals `GW` 2.5 (half) and `GH` 2.2, so 5 x 2.2 m; `AREA` 10 (the area: a half circle that far round the middle of the goal), `PEN` 9 (the spot), `CIRCLE` 6 (the centre circle's radius, new: draw it from this). Boards `BOARD` 1.2 high are still round all four sides and the ball comes back off them. RULES may still move the goals, AREA and PEN a little.
- **Faster legs with it** (RULES, in): a sprint is 7 to 8 m/s without the ball and 6 to 7 with it (it was 5 to 6), a jog about 4, so MOVES' runs have to read right at those speeds. How it plays at this size, with the numbers: `docs/fives.md`, "How it should play".
- `js/fives/data.js` exports `SIDE = 6` and `MEN = 12`: use them, never a 5, 6, 10 or 12.
- It must fit a phone held upright first (390 x 844), then a wide screen.

## Three computers, one branch each, off `claude/kickabout`
Stay in your own files. Need something in somebody else's? Send that computer a message (`send_message`), don't edit it. Push every step that works to your own branch (small commits, `[skip ci]`), and `git fetch` and merge the others' branches when they say something's ready. The chief of staff's session merges to `claude/kickabout` and is the only one who talks to the owner or puts anything live.

**RULES: `claude/kickabout-rules`.** `js/fives/{sim,data,net,index,hud,pitch,cup,board,pad,lines,shout,teamkit,kitpage}.js`, `css/fives.css`, every list the mode's in (menu, lobby, room options, how-to, trophies, leaderboard, fake players), `docs/fives.md`, the tests of all that.
1. FIRST, and push it as soon as a match runs (the other two are waiting): six a side, the new pitch, the name, the net message for twelve, bots that hold their shape on it.
2. The contract below. 3. Impulse, bend, keepers. 4. How it plays: the owner's targets in `docs/wiki/requests-2026-12-25-fives.md` still count (scaled to the pitch), and passes, first touch, shielding, runs in behind, a line that moves up and drops off, crosses, one-twos.

**MOVES: `claude/kickabout-moves`.** `js/fives/anim.js` and new files beside it, `js/fives/view.js` only where it drives a body, `assets/fives/` for the movement data, `tools/fives/`.
Recorded people: the CMU motion capture set (free to use; `tools/studio/bvh.py` and `tools/studio/walk/take.py` read it, from raw.githubusercontent.com): walks, jogs, runs, sprints, turns, stops, side-steps, football kicks. Never Mixamo or anything out of a game. Everybody keeps their own body, arms, hands and way of moving; joints stay inside `js/joints.js`. New bodies for everybody are being made at the moment (`docs/characters/`), so nothing here may depend on one body's sizes. Data small (under ~1.5 MB, loaded with the mode, nothing allocated in play), and twelve men's movement within what ten cost now.

**LOOK: `claude/kickabout-look`.** `js/levels/cage.js`, `js/loadscene/cage*.js`, `js/fives/{turf,chase,warm,crowd,bits,replay,view,tags,kit}.js` (view: everything but the bodies' movement), new files for grass, net and shadows.
Camera: on an upright phone play still runs UP the screen from high behind (the owner's), smoother and closer to TV; on a wide screen a side-on TV camera like the real thing, with BEHIND as the other choice, and the stick always means what you see (RULES' `input()` asks the camera which way is up). TV cuts only for the walk-out, goals, replays, corners and full time. Nothing in ordinary play ever jolts it.
Round the pitch: it can grow from a cage into a small floodlit ground (stands, boards, a proper crowd). No friend twice; no real sponsors on shirts; the crowd's chants are never real ones.

## The contract (RULES writes it, the others read it)
Everything in `docs/fives.md` "The match's contract", plus, on each of `m.men`:
```js
man.strike   // null, or a kick on its way: { in: seconds until boot meets ball, x, y, z: where the ball will be then, foot: 'L'|'R'|'H' (head), hard: 0..1, dx, dz: which way it'll go }
man.save     // null, or a keeper's: { in, x, y, z: where hands and ball meet, hands: 1|2, end: 'catch'|'parry'|'miss' }
man.touch    // null, or the next dribbling touch: { in, x, z, foot }
m.ball.wx, wy, wz   // its spin, radians a second: bends it (Magnus), and it's what the ball is drawn turning by
```
A kick commits, then the ball goes when `in` runs out: about 0.08 s for a tap, up to 0.22 s for a full shot. Quick enough that the thumb never feels it. All of it goes in the snapshot, so a replay and another phone draw the same.

## The limits: `docs/fives.md` "The limits", unchanged, with twelve on
Under 500k triangles and 90 draws, 500 MB at the loading peak, no stop over 250 ms on the way in, the match's step under 1 ms, nothing made each frame. So: blades only near the camera, melting into a striped turf further off, not a million. Never by lowering resolution or anybody's detail. If a limit really can't be met, say the number and what it'd cost.

## Rules (all of `docs/modes/RULES.md` and `CLAUDE.md`), and the ones that catch people
No server changes at all (the live server passes messages on as it is; never test against it, use the tests' own). No pull requests. Never touch the live branch. No GitHub Actions to investigate. No spending: no generated voices, pictures or models. No emojis in the game. Middle of an upright phone stays clear; nothing overlaps. No VR work. One browser test at a time, upright phone first. The players are the owner's real friends: jokes in the game's own style, nothing private about them.

## What the owner gets
1. As soon as there's something to see: a short film of a match on an upright phone (`tools/` has filming scripts; 30 frames a second, 10 to 20 s), one from each of MOVES and LOOK too, before and now next to each other where it helps. 2. Then a link to play. Nothing goes live until they say so.

## How they move: the first draft, gone through frame by frame (MOVES)

A real match on an upright phone: `docs/kickabout/match-upright.mp4`. Film: `docs/kickabout/moves-second-draft.mp4`, the first draft on the left and the second on the right. How it works: `docs/kickabout/moves.md`.

| What was wrong | Now |
|---|---|
| A keeper got up like a plank, swung upright off the floor in one piece | Curls round the ball, over on to both knees, one foot out, up off it |
| ...and dived with both legs straight | The top knee comes up as he goes |
| Setting off, they leaned for a quarter of a second before a foot moved | They step as soon as they're moved |
| A shot had hardly any backswing | The heel comes up behind, higher the harder it's hit |
| A pass finished with the knee in the air and the shin hanging | The foot goes through low, after the ball |
| (Found on the way) the leg stood on stayed folded through a shot | They come up on to it |
| (1 January) Stood still, they went round and round a second of somebody fidgeting, a hand up to 23 cm about | At rest they're still |
| At a run they swapped recordings up to five times a second, two of them with the arms all over the place | They stay on the one they're on; those two are never picked |
| A pass behind them was 10 to 13 cm off the ball | The boot's only turned as far as an ankle goes |
| A keeper could come down from a high dive into the turf | Never lower than the jump still has him |
| Headers were given to somebody up to 1.7 m from the ball (RULES') | Within 0.6 m, every one of 86 in 24 matches |
| Knocked over in the middle of a kick, the leg still kicked | The kick's dropped |

**Still wrong, worst first**
- Pushing off for a dive, and getting up from one, a toe drags 8 to 12 cm across the grass for a frame or two.
- A quick pass can still be 3 to 6 cm off the ball as it goes.
- A shot's follow-through is much the same whoever hits it.

## For the others

- **For LOOK, from RULES, measured at the final speeds with your b781364c merged in:** `fivescam.test.mjs` fails now that they run faster: upright the nearest one's off the picture 9.4% of the time (limit 6) and it jerks 28.5 m/s2 (24), wide TV 24.4, and at your own end the ball's lost 4.3% near and 5.2% far. `fivesui.test.mjs` `ONLY=mates` is a new test of your arrows: upright, nobody off the picture is ever without one; but on a phone on its side an arrow can lie on SPRINT, TACKLE or the move's button, and a mate who's in the picture but under a thumb button has no arrow. `fivesreplay.test.mjs` says 3.55 m: it's the one frame between the ball going out and being put down for the goal throw, which no replay shows.
- **For whoever puts the branches together:** LOOK's branch and the Astro's both changed `chase.js`, `cage.js`, `lawn.js` and `cage.bin`, and clash. RULES has LOOK's in and not the Astro's.
From MOVES, 1 January: **real people for the side of the pitch** are on `claude/kickabout-moves` (not `claude/kickabout-people`: that computer can only push to its own branch). All fifteen are there, with a cup, a pie, a phone, a clipboard and a pushchair: `docs/kickabout/people.md` says who's who and how to put them in. Nothing uses them yet: **KICK ABOUT 5** places them (`js/levels/cage.js`'s `stands` are the flat ones they replace).

From MOVES, 1 January, about the 42 x 68 m pitch (f7633ad1):

- **RULES or LOOK: with the new size the match has no view at all.** `fives.test` FV=entry fails on `claude/kickabout-rules` by itself ("fives getting ready TypeError ... reading '0'", `crowd.js`). The ground still gives its crowd spots for the old pitch, so none of them is past the new goal lines (`view.js`, `const spots`), and `Crowd` has nowhere to put anybody. I haven't merged the new size into `claude/kickabout-moves` until that's in.
- **RULES: people jump.** In 12 matches the match moved somebody over half a metre in one step while the ball was in play 18 times on the big pitch (up to 2.4 m) and 6 on the old one (up to 1.9 m), and a corner's taker by 12.3 m as it started. Kick-offs after a goal or half time jump too, which a cut can hide.
- **Checked on the big pitch** (in a scratch copy, with the crowd put behind the new goals): nobody goes faster than 7 m/s, the hands swing 3.3 to 5.1 a second at 5.5 to 7 m/s, held feet stay put. In five matches of 90 s nearly every kick within reach was within 5 cm of the ball; three were 6 to 7 and one was 38, which I haven't explained. Turning at over 3.5 m/s (1,187 frames) the hips move as smoothly as in a straight line. In two more matches all 44 kicks within reach were within 4.3 cm, the 6 firm ones on it. Still to do: looking at it on film, once there's a match on the Astro (the owner wants no more films on the old ground).
- **LOOK:** the replay keeping kicks and saves works. Three real saves played back: the hands were on the ball in all three, one looked at in a picture.

From LOOK, 1 January, at 42 x 68 m (`claude/kickabout-look`):

- **Joined up** on `claude/kickabout-look`: the Astro with its cars, the opening with the way in off the road (4d47b22a), RULES with the kick-off (e1105ee8), MOVES (0ee5f90c) and LOOK. Start from it. It's here and not on `claude/kickabout` until the owner says a new branch is fine.
- **Measured, joined** (emulated iPhone, 390 x 844, and a wide screen, 1280 x 720; 1 January, afternoon):

  | What | Upright | Wide | Limit |
  | --- | --- | --- | --- |
  | Triangles, the most in a match | 451,000 | 442,000 | 500,000 |
  | Triangles at full time | 431,000 | 456,000 (it was 555,000) | 500,000 |
  | Triangles in the opening | 376,000 | not run | 500,000 |
  | Draws, the most | 52 | 56 | 90 |
  | Memory at the loading peak | 483 MB | | 500 MB |
  | **Longest stop on the way in** | **250 to 366 ms, in the loading, different every run** (it's a turn of the loader's, `js/breath.js`); after the sides are picked 207 to 229, and 277 once in four | | 250 ms |
  | A step of the match | 0.06 ms | 0.05 ms | 1 ms |

- **Where the 100,000 went, and nobody can see it:** whoever's drawn in full isn't drawn under their own shirt as well (`kit.js` `under`: their list of triangles put in another order, no second list; 0.04% of the dots change); of the five behind the goals and the ref only the ones in the picture are worked out (`crowd.js` `seen`); at full time only the star's in full, the row behind him being all the same distance off.
- **The upright camera (1 January 2027; `js/fives/chase.js` `IN`), two thirds of the way in:** whoever has the ball is 8.8% of the screen tall (an eleventh; it was 6%), 10% by their goal. It's lower, nearer and a wider lens, and their crossbar's always held just under the score, so from halfway on their goal's in the picture 89% of the time (41% from right in close), 95% in shooting distance, and only net, boards and a bit of field are over it. The ball's off it 0.3% of the time. Before and now: `docs/kickabout/camera-before-now.jpg`. `fivescam` holds it to all of that.
- **Team mates on the screen: 0.87 on average, two or more 20% of the time** (the old far-off camera: 1.19 and 32%). The camera can't give you two most of the time: that takes whoever has the ball down to 4.5% of the screen, smaller than they ever were (two or more then 61%; at the old 6%, 39%). They stand too far off for an upright phone (the second nearest 10 m, up to 17): **RULES**, two of them coming to within 5 or 6 m of whoever's got it, one ahead to each side, would do it. Till then they have their arrows and names.
- **Pass it a long way and you're whoever it's going to,** off the picture for about a second till the camera's there. It comes out to get you both in, and you have a gold arrow and name of your own till you're in it (`tags.js`). `tools/fives/film.mjs` counts how much.
- **The light:** plain daylight, no golden hour (`dayOf` in `index.js`). The boards down the touchlines burnt out only in the golden sun: looked at from both sides in daylight, grey, night and rain, nothing's burnt (`tools/fives/look.mjs` `wingl,wingr`).
- **The opening's computer:** the crash as the opening ends is mended by your own fix; `fivesopening` and `cage` pass with `claude/kickabout-opening2` in (154,370 triangles, limit 155,000).
- **The real people's computer (KICK ABOUT 5), joined:** your people were sent to the chip just after the kick-off and stopped the picture 399 to 419 ms, every time. They wait now as the plain crowd does (`view.js` `quiet`: nothing in the first six seconds of play, then when the ball's out): 202 ms at most in four goes. (And whoever they load with is 40 m under the ground, `real.js`: he was stood on the centre spot while he waited.) Till then the plain ones are there.
- **The kick-off at 42 x 68:** nobody takes it off you however long you wait (`fiveskick`, 7.5 s left standing); a computer's taken it in 1.2 s, 1.5 at the most.
- **Films of it:** `docs/kickabout/match-day.mp4` (30 s in plain daylight, one cut: the kick-off, a tackle, a save, a break, Harry's goal and its replay). Another: `SKY=sunny node tools/fives/film.mjs <folder> 60`, or `PICS=0` for a whole match counted and not drawn.
- **RULES, joined:** all your sums pass with your newest. `fiveskit` fails, here and on your branch by itself: on the sides, before the lettering's loaded, "CONNOR" and "AIDAN W" don't fit. `fivesgoal` ("key, and it went to somebody who wasn't lit up") and `fivesroom` (the shot from 14 m never went in) each failed once and have passed three times since: they depend on what the others happen to be doing.
- **The Astro's helper, where the cameras stand** (leave it clear, or make it see-through as `cage.eye` does): upright up to 13 m behind either goal line and 8 to 21 m up; TV at x = 33, 12 m up, z from -18 to 18, looking across; a corner's about 9 m out from the flag, 4.7 m up.
- **The Astro's helper:** the crowd's all on the walkway, which is the TV camera's own side, so a wide screen sees nobody watching in play. A few behind the far touchline by the dugouts would put that right. My short pile (real tufts within 7 m of the camera) went with the old ground; it's in `b781364:js/levels/lawn.js` if you want it back for close-ups.
- **RULES:** your nearest two team mates now have an arrow and their name at the edge of the picture when they're off it (`js/fives/tags.js`, `tags.edge` says who), and so does whoever's shouting for it. It keeps under the score and over the stick and buttons, and gives way to `keep` as names do.
- **RULES:** a second team mate is usually 10 m from you since cc496f4d and can be 17 m, and the next two are off an upright phone's picture about 64% of the time. Closer support would show more of them than any camera can.
- **MOVES:** the tape keeps every `strike`, `save` and `touch`, and the ball the moment it's hit, so a replayed save has his hand on the ball (looked at: 2 cm).

## Finishing it (2027-01-01, `claude/kickabout-finish`)

- **The numbers.** Upright 305k to 399k triangles at most and 47 draws; wide (1280x720) 466k and 57 (it was 597k: two in full and everybody else in the picture at a goal). Now whoever scored is the only one in full, in the celebration and when it's shown again (`view.js` `levels`). Loading: 494 to 541 MB over several goes, the same as before; the most is while the squad's bodies load, as on every map, and the ground puts 5 MB on it. The line-up's longest stop is 223 to 260 ms on a test machine, 45 ms of it ours and the rest its software drawing.
- **Team-mates off the picture: the camera can't.** Leaning it 1.4 m over to them gets two of them on it 23% of the time, not 19, and the ball's off it 7%. Left as it was; the arrows say where they are, and two on the same edge keep apart (`tags.js` `EDGE`).
- **What looked least like a match, mended:** the camera stops 2 m in from a touchline (`chase.js` `rail`; the boards cut the picture in half); natural grass, not blue-green (`lawn.js`); white lines and bright shirts don't glow in daylight (`cage.js` `mood`); the keepers have shirts of their own (`teamkit.js` `keepers`); a side never has sleeves in the other's colour (`mixed`, `settle`); dark sides' names are lighter (`up`); the ref keeps 8 m off and out of the way (`crowd.js`); no dotted line down the armholes (`kit.js` `bibPat`); a scorer with the sun behind them has light on their face (`cage.js` `face`).
- **Nobody drawn at all:** a browser won't draw the people with a shadow picture that has nothing in it (`sunlight.js` `noSun`, called by `cage.js` and `bowl.js`; `fiveskick` checks it). Each is one dot there, not 12 MB; `aside` gives it its full size back for a place that draws in it.
- **The opening, wide:** 475k triangles and 72 draws at most (it was 563k). Past 38 m (through an ordinary lens) the players have a third, lighter list, made from their own points as they're dressed (`kit.js` `sleeves` `l3`, `bib3`): the same to look at, side by side at four times the size. `WIDE=1 PART=solo node run.mjs fivesopening.` counts it, and says which shot's the heaviest.
- **The opening at night, in rain, in fog:** looked at on an upright phone. In fog the crowd, everybody outside, the scoreboard and the stars had none of it on them: now they have (`stands.js` `AIR`, `haze`).
- **Till the lettering's here** (Barlow), the phone's own is made as narrow (`fives.css` `Barlow Till`), or six names across were cut off.
- **Two whole matches watched at real speed (2 January), and what was mended:** backs stay over hips at a run (the head swung 10.7 cm side to side, now 5.2: `moves.js` `STEADY`) and nobody jogs about bent double (`BEND`); two orange sides never meet (`teamkit.js` `mixed`, `settle`); a shot in off the keeper is the shooter's goal, not an own goal (`sim.js` `half_`); a celebration's shouted words stay below the score, on the screen and out of the replay (`fx.js` `Words.under`); no ring round the scorer in the close-up; raindrops are round close to. Night, rain, fog and a storm looked at, match and intro.
- **A wide goal was over the limit, and isn't** (547k triangles, now 450k at most over 36 wide goals; 366k upright): people in the crowd with real bodies were never put away the first time the camera left them, and stood stock still in full 60 m off (`real.js`, `off` not set). Put away, their plain one's back; coming back, never next to their own double. `tests/fivesreal.test.mjs`.
- **Two things an earlier merge had dropped, put back:** RACE A MATE's nine loading pictures (off the list in `js/loadink.js`) and `assets/models/CREDITS.md`. Everything else shared with claude/next was gone through word by word: only the football's own names and pictures differ.
- **Tried and undone:** helpers standing nearer (5 m, not 10) only brought them 0.9 m nearer and broke `fivesim` and `fivescam`: the ball's moved on every 1.1 s.
- **The owner's to say:** Ethan's celebration (`hala`) says a real club's name and has it on his scarf. It's his original and it's in the live football now, so it's been left; all his others have a real brand in them too.
- **Stops in the opening** (measured with the pixels not drawn, as this machine has no graphics chip): 163 to 195 ms at most while it plays (a burger made for the match, `bits.js`). As it starts there's one of 340 to 390 ms, 44 ms of it ours and the rest the browser painting: only a real phone can say what that is there.
- **A minute of it, uncut:** `docs/kickabout/match.mp4` (kick-off, off the post, Joe's goal and the replay, the equaliser).
- **The new bodies (2027-01-02, claude/next 2.31.549, `js/bodies.js`, on for everyone) are in, and the match is right with them:** shirts, names, numbers and badges sit on them (`fiveskit`, and looked at close), a goal's 410k triangles at most wide and 333k upright, memory 230 MB and level over six matches, the opening and the goals pass. The shirts and far-off people come from `assets/fives/<id>_body.*`.
- **Shirts on the new bodies** (`FIT` in `js/fives/kit.js`): each one's own sleeves, hem and collar measured, so nothing of theirs shows; long sleeves get a long-sleeved shirt, an open jacket gets a shirt hung straight over it (`drape`). `docs/kickabout/kits.jpg` is all sixteen in both kits, front and back (`node tools/fives/kits.mjs <out> [ids]`, `NECK=1` close up, `FLAT=1` with a ruler). Ian and Joe wear hoodies (Joe's has a bodywarmer over it): `HOODS` and `unhood()` take the hood off, lay the cloth down on the shoulders, give them a neck in their own skin and a round collar, and put one smooth shirt underneath (`lining`) so there's no slit anywhere. Made in steps of their own while the line-up loads (`cutSteps`). `docs/kickabout/kits_hoods.jpg` is just those two. A new or changed body needs its line in `FIT` measured again.
- **The opening with the new people:** `docs/kickabout/opening-new-people.mp4` (45 s, upright, plain daylight, silent). Hands looked at close up, a keeper's and a player's: right, and the same in the lighter body a goal is shown with. The lightest has stumps for hands and is only drawn under 70 points tall, where a hand's three. All twelve in each match looked at are `_body`, and their far-off lists fit.
- **Not KICK ABOUT's, and there on claude/next too:** in one fall over a leg (`fallT`) a hand goes 7 to 15 cm under the grass for a tenth of a second (`FV=tackle fivesview`, old bodies or new). `js/armpath.js` won't let an arm go faster than an arm does, after the match has laid the body on the grass: the arm work's to mend, not ours.
- **`fives` on a machine with no graphics chip:** the line-up's first picture stops it 250 to 300 ms (limit 250), 16 of it ours and the rest drawing. Only a phone says. Its memory figure's taken once the browser's finished clearing up (14 MB comes and goes for two seconds).
- **The rest of the suite, ours beside claude/next (2027-01-02):** nothing found that only KICK ABOUT breaks but The Astro's card in the map picker (8px cut off: mended). `ambience`, `crowd20` and `ronnie` come and go, on claude/next too or on a second try.
- **Going live:** `python3 tools/release/bump.py . <version> "KICK ABOUT: six a side at The Astro, Waterside Farm, rebuilt to look like the real place"`, then `tools/stamp.py`. Not before the owner's yes.
- `tools/fives/film.mjs`: `SIZE=1280x720`, and `EVERY=6` for a picture every six seconds.
- **Team shirts go missing when somebody's model changes:** their lighter body in `assets/fives/<id>.lod` no longer fits and they play in their own clothes. Cut them again with `tools/fives/lods.mjs` whenever bodies change (the new bodies will need it). `fiveskick` names anybody without one; all sixteen looked at, 2027-01-01.
