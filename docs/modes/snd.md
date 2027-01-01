# SEARCH & DESTROY (`snd`)

Two teams, one bomb. Maps: the Oysterfleet (`pub`), Lidl (`shop`), Lewis's house (`garden`). Bots fill the sides.

**Files.** `js/snd.js` is the match (rounds, bots, money, the bomb); mixed into it: `js/sndguns.js` (your guns), `js/sndui.js` (all you see and press; the scoreboard and the pop-ups' own look are `js/sndhud.js`), `js/sndfx.js` (tracers, holes), `js/sndblast.js` (everything that goes off), `js/sndreal.js`, `js/sndworld.js`, `js/sndbots.js` (how the bots move and fight, both games). `js/sndreplay.js` = the round's winning kill, seen again. `js/sndkit.js` = the guns' numbers and models; `js/sndshop.js` = the shop; `js/weapons/` = the remodelled guns and items; `js/camos.js` = camos; `js/tphold.js` = guns in other people's hands; `js/fparms.js` = your own arms.

**GUN GAME (`gungame`).** Its second game, on the same maps: `js/gungame.js`, built on the match in `js/snd.js` (a change there is a change to both: run `gungame` as well). The bat: `js/gunbat.js`.

**The owner's calls**
- GUN GAME: every kill gives you the next gun, first through them all wins. Everybody for themselves, 1 to 20 with bots, on your own too. Back in a couple of seconds, somewhere nobody can see. Every gun, easiest to hardest, and a daft hand-to-hand one last; being finished off by hand drops you a gun. No shop, no money, no bomb, no food guns. LAST GUN for everybody.
- Picking a team and getting your kit is INSTANT. No freeze after PLAY, in a room either.
- Buy time 12 s. The shop's full screen on a phone. SHOP and EMOTE both fit during it.
- Pick-ups: the ammo box, the health kit and THE BOMB, nothing else. No armour, no power-ups, no food guns.
- THE BOMB is a plain bomb. No rings on people.
- Every shot has its own clear sound; hits show a small marker and the body flinches where it's hit.
- Explosions are big, easy to see, deadly up close; walls block them.
- Lidl's defenders start at THE FREEZERS.
- Everyone watches the kill that won the round (or THE BOMB, or the defuse) before the end screen, 3 to 4 seconds of it; a tap skips it for you. It never holds up the next round, and it's never shown when the clock ran out.

- What's on the screen in a round (picked 2026-12-29): the pub scoreboard at the top, US and THEM on flip cards (a card turns when a round's won, once its kill's been watched), the time between them, a row of lights each for who's still up. YOU'RE OUT and ROUND WON at a slant in the middle, with whoever got you over the first; THE BOMB'S DOWN in red; who you got, with their face, under the scoreboard. A match ends with YOU WON, YOU LOST or A DRAW and nothing else. The shop stays as it was. GUN GAME: you and whoever's in front on the cards, a light a gun.

**Traps**
- The scoreboard's drawn in em: `js/main.js` `layout()` sets one number (its font size) and its place, then `snd.laneAt`, the lane under it for the pop-ups (`js/sndui.js` `laneTick`). The big words are the game's one band (`big(kind, o)`, `js/band.js`), so only one's ever up.
- Nothing in a fight may add to the page or measure it: faces are in the page before the first shot, and a pop-up is a class changing (`tests/sndhud.test.mjs` counts it).
- Other people are drawn from messages: anything that decides a kill is the host's or the shooter's, and `tests/mpcatchup`-style line drops must come back right.
- The first of anything (an explosion, a gun, somebody's body) can build a shader in the middle of play: get it ready beforehand (`js/shaderwarm.js`, `js/gunsahead.js`).
- What the mode doesn't need is let go of as it starts (`docs/WHERE.md`: "What Search & Destroy has no use for"). Don't keep a list of meshes or people at the top of a file: it holds the whole last game.
- **The bots** (`js/sndbots.js`): they speed up and slow down (`PACE`), never stand in each other, each side splits between the ways to a site, defenders hold posts that look at the ways in, they crouch, use cover, stop to shoot and fire in bursts. Anything that puts a bot somewhere goes through `botGo`. Numbers, not guesses: `tools/shooters/measure.mjs` (a match in a minute, and `DUELS=` for how fast you go down).
- **Aiming is the gun's own sights** (`js/sndguns.js` `OPTIC`, `POST`): the tube is looked through (`js/fparms.js` `fpHole` cuts the view through it) and `#sd-adot` is its glass and dot, lined up each frame. A gun that gets a new sight needs its line in `OPTIC`; `SND_ONLY=guns` says so.
- **Kick** is two springs on the view (`U.ks`, `kickTick`): a shot, a hit on you and a blast all go through them. Nothing else moves the view.
- **By ear:** a shot, a step and a blast are duller and quieter for each wall between (`wallsTo`); a near miss is a snap (`sd_snap`); team-mates' steps are quieter than the other side's.
- **Smoke knows the room** (`js/sndblast.js` `blastRoom`): it needs the ceiling, and a level's solid boxes don't have one, so each map gives `room.ceilAt(x, z)`. A new map without it: smoke goes up as if outdoors.
- Your own hits are one number that adds up by the sights (`#sd-dn`), not one each.
- `P.moveEase` (`js/player.js`) is this mode's only: cleared on the way out.
- To see it: `tools/shooters/film.mjs` (films on its own clock), `beside.sh` (before and now, one after the other).

**Quickest tests.** GUN GAME: `GG_ONLY=game,me,hud,room,hostile,mem,menu PLACES=pub node run.mjs gungame`. The replay: `REP_ONLY=duels,seen,me,why,room,mem node run.mjs sndreplay`. `SND_ONLY=<part> node run.mjs snd.test` (parts are in its first lines; its mp and guns parts are unreliable on GitHub), `sdonline`, `sndmemory`, `bombhold`, `fparms`, `weapons`, `sdrings`. Memory: `QM=load PLACES=pub MODES=snd node run.mjs quickmem`. The scoreboard and pop-ups: `PARTS=board,pops,end,gg node run.mjs sndhud`.

## The random sky, and these two games (1 January 2027)
- **Names in the guns' shader** (`js/weapons/mat.js`) share one program with `js/sunlight.js`: both had a `wWear`, so no gun was drawn at all. A new name in either: check the other. `node tools/shooters/film.mjs` prints any shader that won't build.
- **Muzzle flash:** `flashLit` (`js/sndfx.js`) borrows the explosions' lamp (`lampTick`, `js/sndblast.js`; `kit.js` lendLight) for 0.07 s. One lamp for everybody: yours first, else the nearest. Fast guns are softer, so a room never strobes.
- **Rain:** `rainUnder(0.28)` (`js/audio.js`) turns it down in these two only, and steps are louder on wet ground.
- **The winning kill's film** puts a rim of light on the two it's about (`rimMat`, `js/sndreplay.js`): a second see-through drawing of their bodies, only during the film.
- `SKY=night` films any scene in any sky.
