# 5-A-SIDE (mode `fives`, place `cage`): the design

The owner, 2026-12-24: "add a 5 a side game that is possible to play thats detailed, think of 30 things to add to this game mode and add them all, make it so it runs smoothly, keep testing until it works smoothly with no lag on entry and no crashing. **The main one is no lag on entry.**"

Ten people from the squad in a floodlit cage by the estuary. On an upright phone the pitch runs UP the screen: you attack upwards, the camera's high behind the play. Your thumbs do everything: a stick on the left, PASS and SHOOT on the right. One person plays with nine bots, or up to ten real people share the two sides and bots fill the gaps (more than ten: the rest are the crowd, on next: winner stays on).

## The thirty
1. **THE CAGE**: a new place made for this: 3G turf with worn goalmouths, kickboards, mesh fence, floodlights, dugouts, a tea hut, the estuary and its lights behind.
2. **A real ball**: it rolls, bounces, bends with spin, comes back off the boards, rattles the post and the bar.
3. **Real passing**: a tap finds the mate you're pointing at, a hold is a through ball or a lob; one-touch if you press before it arrives.
4. **Shooting**: hold for power (too long goes over the fence), aim with the stick, bend it by steering as you let go; volleys and headers off a cross.
5. **Skills**: step-over, drag-back, roulette, and the nutmeg (MEGS!): a double tap of SPRINT with a direction.
6. **Tackles**: a poke, a shoulder barge, a slide. Whoever's caught goes over properly (the ragdoll).
7. **Keepers who dive**: they come off the line, tip it over, parry, hold it, throw it out. RUSH KEEPER as an option.
8. **You're the nearest one**: on your own you switch to whoever's best placed, by itself or with a tap; in a room you stay yourself.
9. **Mates who play**: bots make runs, mark, press, cover, and shout for it. Four levels: SUNDAY LEAGUE, DECENT, SEMI-PRO, RONNIE'S ON FIRE.
10. **Player cards**: PAC SHO PAS DRI DEF and **EAT**, an overall and a joke for all sixteen; how each really plays follows from them.
11. **Pick your five**: captains choose in turn with the cards up, or one tap for SORT IT OUT.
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
23. **Daft moments** (an option): Lewis's two dogs run on and nick the ball, it goes over the fence and somebody has to fetch it, a floodlight goes off, BIG HEADS.
24. **Penalty shoot-out** when it's level, with its own camera: swipe to place it, swipe to dive.
25. **Golden goal**, NEXT GOAL WINS in the last minute if you're level, and time added on.
26. **THE RONNIE CUP**: on your own, a knockout of eight sides of the squad with silly names, a bracket and a cup to lift.
27. **Full time**: the score, the scorers, everybody's rating out of ten, and MAN OF THE MATCH.
28. **Numbers that last**: goals, assists, megs, saves, wins, kept against your username, with a 5-A-SIDE board on SCORES and trophies for it.
29. **Room options**: 2, 4 or 6 minutes, bots' level, rush keepers, scran, daft moments, weather, and sides: SHUFFLE, KEEP or PICK.
30. **A controller**: a PS5 (or any) pad by Bluetooth: sticks to run and aim, X pass, O shoot, square tackle, R2 sprint, triangle through ball, with the buttons shown on the screen when one's there. Built so other modes can use it later.

## How it's built
| File | What | Whose half |
|---|---|---|
| `js/fives/sim.js` | THE MATCH: pitch, ball, ten players, rules, bots, keepers, set pieces, cards, shoot-out. Plain JavaScript, no three.js, no DOM, no clock of its own, its own seeded random numbers: runs in Node | A |
| `js/fives/data.js` | The cards, signature moves, side names, bots' levels, options | A |
| `js/fives/net.js` | Who runs it (the host), what's sent, guessing ahead on a joiner, taking over when the host goes | A |
| `js/fives/cup.js` | The Ronnie Cup's bracket and results | A |
| `js/levels/cage.js` | The place | B |
| `js/fives/view.js` | Everybody and the ball drawn from the match's state: running, kicking, diving, falling over, celebrations, replays, the cameras | B |
| `js/fives/hud.js`, `css/fives.css` | Score, clock, buttons, cards, pick screen, full time | B |
| `js/fives/pad.js` | Controllers (Gamepad API), and which buttons to show | B |
| `js/fives/index.js` | The mode itself: `start`, `update(dt)`, `dispose`, wired into `js/modes.js` as Boss Fight is (`grep -n "'boss'" js/*.js`) | B |

### The match's contract (both halves build to this; changing it means telling the other)
Metres and seconds. The pitch: x across, -9 to 9; z along, -14 to 14; y up. Side 0 attacks -z, side 1 +z. The view turns the camera round for side 1, so everybody attacks up their own screen.
```js
import { Match } from './sim.js';
const m = new Match({ seed, sides: [[ids x5], [ids x5]], opts });   // ids: the squad's; index 0 of each side is the keeper
m.step(dt, inputs);        // dt fixed at 1/60. inputs: Map(slot 0..9 -> {mx, mz, sprint, pass, shoot, tackle, skill, sig}); mx,mz -1..1 in pitch metres' directions; pass/shoot: seconds held, let go = the press ends; no entry = a bot
m.phase;                   // 'kickoff' | 'play' | 'goal' | 'set' | 'half' | 'pens' | 'full'
m.score, m.clock, m.half, m.ball {x,y,z,vx,vy,vz,spin,owner}
m.men[slot] {id, side, keeper, x,z, vx,vz, face, act, t, stam, meter, scran, down, out}
   // act: 'run' 'kick' 'pass' 'header' 'slide' 'barge' 'dive' 'hold' 'throw' 'fall' 'up' 'skill' 'sig' 'eat' 'cheer'; t: seconds into it
m.events                   // [{t, k, ...}] since last step: 'goal' 'shot' 'save' 'post' 'pass' 'meg' 'tackle' 'foul' 'card' 'out' 'whistle' 'half' 'full' 'scran' 'daft' 'sig'
m.snap() -> Uint8Array;  m.load(bytes)      // everything needed to carry on from there: at most 400 bytes
```
The same seed and inputs give the same match, on any machine.

## The limits (they come before any extra)
Everything here is measured on an emulated iPhone, and is SIMULATED until the owner's phone says so.
- **Entry: no stop over 250 ms from PLAY to kick-off** on a machine as fast as the one the other limits use (scale it the way `tests/loadstops.test.mjs` does), and never one over half the pub's longest. PLAY to kick-off no longer than the pub's free roam.
- How: the place is a few merged shapes from one small atlas (**under 60k triangles, 25 draws, 40 MB**), nothing from other places. People are the ones the lobby has already made wherever it can keep them; the rest come one at a time while the sides are being shown (the cards and the walk-out are what's on screen while things load, and they're real things to look at, not a spinner). Each material's shader made before it's first seen, one a frame. No 2D canvas bigger than 512. Nothing made for the first time in play: the first goal, replay, ragdoll and firework are warmed behind the walk-out.
- **In play:** under 500k triangles and 90 draws with all ten and the crowd in, **500 MB at the loading peak, 380 settled**, nothing allocated each frame, and the match's own step under 1 ms.
- **Ten matches in a row** end with no more held than after the second.
- **Never crashes:** a player leaving, the host leaving (somebody else carries on from the last snapshot), a phone going to sleep and back, a turn of the phone, junk messages.
- Quality isn't what gives: the people are the squad's real models, their own faces and hands.
- HUD: the owner's rules (`CLAUDE.md`): nothing over the middle of an upright phone, nothing over anything else.

## Tests
`tests/fivesim.test.mjs` (Node only: 200 matches at every level, every rule happens, nobody and no ball ever out of the pitch or NaN, same seed same match, snapshot and carry on, junk inputs, scores that look like football: 3 to 12 goals in 4 minutes), `tests/fives.test.mjs` (the real game on an upright phone: entry stops, memory, draws, a whole match with the bot playing, ten in a row, every option, HUD overlaps at 360x640, 390x664, 390x844, 430x932), `tests/fivesroom.test.mjs` (two real players and bots on the room server; the host leaves).
