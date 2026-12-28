# SEARCH & DESTROY (`snd`)

Two teams, one bomb. Maps: the Oysterfleet (`pub`), Lidl (`shop`), Lewis's house (`garden`). Bots fill the sides.

**Files.** `js/snd.js` is the match (rounds, bots, money, the bomb); mixed into it: `js/sndguns.js` (your guns), `js/sndui.js` (all you see and press), `js/sndfx.js` (tracers, holes), `js/sndblast.js` (everything that goes off), `js/sndreal.js`, `js/sndworld.js`. `js/sndreplay.js` = the round's winning kill, seen again. `js/sndkit.js` = the guns' numbers and models; `js/sndshop.js` = the shop; `js/weapons/` = the remodelled guns and items; `js/camos.js` = camos; `js/tphold.js` = guns in other people's hands; `js/fparms.js` = your own arms.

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

**Traps**
- Other people are drawn from messages: anything that decides a kill is the host's or the shooter's, and `tests/mpcatchup`-style line drops must come back right.
- The first of anything (an explosion, a gun, somebody's body) can build a shader in the middle of play: get it ready beforehand (`js/shaderwarm.js`, `js/gunsahead.js`).
- What the mode doesn't need is let go of as it starts (`docs/WHERE.md`: "What Search & Destroy has no use for"). Don't keep a list of meshes or people at the top of a file: it holds the whole last game.
- Known: the first explosion still builds a shader; about 80 MB is held after a free roam (branch `claude/snd-held`).

**Quickest tests.** GUN GAME: `GG_ONLY=game,me,hud,room,hostile,mem,menu PLACES=pub node run.mjs gungame`. The replay: `REP_ONLY=duels,seen,me,why,room,mem node run.mjs sndreplay`. `SND_ONLY=<part> node run.mjs snd.test` (parts are in its first lines; its mp and guns parts are unreliable on GitHub), `sdonline`, `sndmemory`, `bombhold`, `fparms`, `weapons`, `sdrings`. Memory: `QM=load PLACES=pub MODES=snd node run.mjs quickmem`.
