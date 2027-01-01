**For the update (1 January 2027).** Final code: `fbc41624` on `claude/shooters` (`claude/graphics` up to `58934cab` is in it).
Update note: SEARCH & DESTROY and GUN GAME: the others move and fight like people, you aim down your gun's own sights, and your health number works again.
Joining it up: keep `wRub` in `js/weapons/mat.js`. With the old name (`wWear`, also in `js/sunlight.js`) no gun is drawn.
Two phones in a room: 60 frames a second, longest frame 44 ms, nobody stood in anybody (0.5% of the time in the pub, 0 at Lewis's).

# The shooting games, looked at fresh (1 January 2027, 2.31.543)

SEARCH & DESTROY and GUN GAME played and filmed on an upright phone (390x844) as somebody new would play them, and the
bots left to play whole matches with the numbers counted. Everything here is from the game running on a test machine, not
a real phone.

How: `tools/shooters/film.mjs` (films, on a clock of its own) and `tools/shooters/measure.mjs` (the bots, in numbers).

| The bots, a match each (S&D) | Oysterfleet | Lidl | Lewis's |
|---|---|---|---|
| Stood inside somebody else | 15% of the time | 23% | 13% |
| Sudden starts and stops, each bot, a minute | 41 | 74 | 58 |
| Crouched | never | never | never |
| First hit to going down | 8.6 s | 3.6 s | 6.8 s |
| Shots that hit | 16% | 19% | 25% |

## The fifteen worst, worst first

1. **People walk inside each other.** A side sets off down one line and two or three of them share the same spot, all the way across the map.
2. **Bots start and stop dead.** From nothing to full speed and back in one picture, and they slide from side to side at one speed for as long as a fight lasts.
3. **Nobody uses the place.** No cover, no crouching, no stopping to shoot. They stand in the open and trade shots for eight seconds.
4. **A side isn't a side.** The attackers all take the same way to the same site. Defenders stand near it looking at a wall, picked at random.
5. **Explosions are cut off flat.** The fireball and smoke end in dead straight lines where they meet the floor, the ceiling and a wall.
6. **AIM puts the gun away.** It drops to the bottom of the screen and a floating red ring comes up instead of the gun's own sights.
7. **A shot has no weight in your hands.** The view jumps in a single picture and slides back; nothing rises or settles.
8. **You start and stop dead too.** Full speed the moment the stick's touched, none the moment it's let go.
9. **Being shot hardly shows.** From outside, a hit moves the body a few centimetres.
10. **You can't hear where a fight is.** A shot behind two walls sounds like one in the open; one past your ear makes no sound at all.
11. **Bots shoot like machines.** The trigger's held till the gun's empty at any range, dead on or a metre and a half off, nothing in between.
12. **Little numbers climb up the sky.** Every hit's number floats over the name tag and up, a column of them a few pixels high.
13. **The boxes nag.** AMMO FULL and ALREADY FULL every time you walk past one you don't need.
14. **The winning kill's film** has plain lettering that's nothing like the rest of the game, and now and then a wall in the way.
15. **Waits and weight.** Stops while loading, the shop's gun not drawn every picture on a slow machine, about 80 MB held after a free roam.

## For whoever has the bodies and hands (not touched here)

- The thumb and fingers cover the pistols' slides when they're aimed.

- Ronnie's left forearm comes straight up at the screen with a pistol: a big bare arm up the middle of the picture.

## What was done about them (1 January 2027)

| | Before | Now |
|---|---|---|
| Stood inside somebody else (pub, Lidl, Lewis's) | 15%, 23%, 13% | 1.6%, 1.3%, 2.8% |
| The same, on the screen of somebody who joined a room | 30% | under 1% |
| Sudden starts and stops, each bot, a minute | 41 to 74 | 3 to 5 |
| A bot against you, mean time till you're down: rifle, 8 m, stood still | 3.0 s | 3.2 s |
| rifle, 15 m, walking | 4.0 s | 4.5 s |
| pistol, 8 m, stood still | 7.2 s | 5.3 s |
| SMG, 6 m, walking | 7.3 s | 6.8 s |

No gun's damage was changed: the last four rows are how well the bots shoot.

- 1 to 4 and 11: `js/sndbots.js`. 5: smoke and fire know where the walls and ceiling are. 6 and 7: the gun's own sights, and a kick that settles. 8: you speed up and slow down. 9: bodies take a hit. 10: walls muffle, near misses snap. 12: one number by the sights. 13: a box says it's full once, if you stand on it.
- 14: the film's in the game's lettering, opens with everybody already in place, and keeps both of them in the picture as they fall. Walls in the way, 16 films a map: none in the pub or Lidl, 1 in Lewis's.
- 15: the 80 MB was already let go of in the live game (measured again: nothing held). The shop draws its gun in every frame the browser gives it (187 of 187). In play, the game's own work never stopped anything for more than 120 ms in S&D. Loading still has two longer stops on this slow machine: the first picture (0.5 to 1 s, building shaders) and the map being made (about 0.3 s). They're every mode's, not these two's.
- Found on the way: **your health's number never changed**. It said 150 all match while the bar went down. Fixed.

- The yellow light over the dropped bomb stood right through people in the winning kill's film. Gone.

Films (each thing before, then now): `1-worst-five.mp4`, `2-the-rest.mp4`.

## Afterwards: two small faults, and the new sky

- What to do ("Plant at A or B") is one line, at 390 and 320 wide.
- The two in the winning kill's film have a little rim of light, so dark clothes show on the pub's dark carpet.
- With the new light no gun was drawn: a name used twice in the shader. Fixed.
- A muzzle flash lights the shooter and what's near them.
- Somebody about 30 m off stands out as well at night as in golden light. Fog and a storm are harder: pale clothes in a storm stand out about half to three quarters as much.
- In a storm, feet on tarmac were drowned out from 5 m. Now they're clear at 12 m.

Against the live game, pub, S&D, this machine: memory held 602 MB (live 586), the same peak (843 and 845). A frame's draws and triangles: the pub and Lidl the same, Lewis's 129 draws and 0.9 M triangles (live 295 and 3.7 M). **Loading is about a fifth longer: 22.4 s (live 18.7, `claude/graphics` alone 24.6)**, so it comes with the new light: theirs to look at.

## Ideas for the owner to pick from (none of them built)

1. **Gun attachments**: one of three sights and a quieter barrel for each gun, earned by using it.
2. **A practice range** behind the pub: pop-up targets, every gun, your best time kept.
3. **Player of the match**: the best moment of the whole match at the end, not only the last kill.
4. **A third smoke-and-noise item**: a fog can and a banger, to help a side get into a site. No damage.
5. **Call-outs on the map**: hold the map to put a mark everybody on your side sees.
6. **Team deathmatch**: two sides, first to 40, everybody comes back.
7. **A new map made for it**: the high street at night, with an upstairs.
8. **Bots you can set**: easy, normal or hard when you start.
