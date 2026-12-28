# 5-A-SIDE (`fives`, THE CAGE) and ROCKET LEAGUE (`salad`, the bowl and two more arenas)

The full designs are `docs/fives.md` and `docs/salad.md` (25 KB each): read their list of headings (`grep -n "^#"`) and only the part you need. The match in each (`js/fives/sim.js`, `js/salad/sim.js`) has no three.js in it and runs in plain Node: try things there first.

**The owner's calls, both**
- NOTHING in ordinary play jolts the camera: no flip, hit, bump, countdown or flat-out shake.
- It must read as a football. No dogs, lights-out or big heads. The matches start at once: no lag on the way in.
- Loading pictures as detailed as the other maps' (`docs/modes/maps.md`).

**5-A-SIDE.** `js/fives/index.js` (the mode), `hud.js`, `view.js`, `anim.js` (moves: falls are played, not physics), `kit.js` (shirts), `cup.js`, `net.js`. Passes lock on to a mate; a tap's a tackle and a longer press is a slide; nobody can tackle the keeper holding it, or the side kicking off; both sides stay in their halves at kick-off; you play as your keeper once they've got the ball, never to make a save; a bold ring round you, a faint one round who you'd switch to, the same colour. Slow and like FIFA. The commentary's a few short clips: more voice needs asking.

**5-A-SIDE's kits.** The KIT button on the sides screen (`kitpage.js`; `teamkit.js` has the colours, badges and ready-made teams; `kit.js` draws the shirts). Anything in a side's colour uses `this.cols` in `index.js` or `--c0/--c1` (words on the dark), `--k0/--k1` (the shirt) in the css: never `COL`, which is only what there is before there are kits. A side's name is `this.names()[side]`, typed by a player: `hud.esc` it, and it can be sixteen W's: a new place for one goes in `FIT` in `hud.js` (`fitWords` sizes it), its column `minmax(0, 1fr)`, and in `fiveskit`'s `names`. GitHub's machines draw letters whole pixels wide (up to 9% wider when small): the tests' browser does too (`HINTED`). A guest can be in before the host's phone is listening: `heard()` tells it their kit again. A new colour, pattern or badge goes on the END of its list (the numbers are what's saved and sent), and needs a newer game on both phones: an older one shows the bibs. Test: `ONLY=facts,page,match,names,letters,room node run.mjs fiveskit`.

**ROCKET LEAGUE.** On screen it's always ROCKET LEAGUE; files, saved settings and the mode's id stay `salad`. `js/salad/index.js` (the mode), `hud.js`, `garage.js` (before a match), `locker.js`, `rules.js` (kinds of game), `cars.js` and `data.js` (whose car's what), `net.js`. Sizes, camera and handling are the real numbers (THE NUMBERS): don't change them for looks. No speed lines at all, no horn. Let go of the stick and it stops. In the air it spins slowly. Quick chat is small and top right, chat top left in one box, with a cooldown message. The countdown, goals and write-offs go in the middle. Nothing of the other game's: no logo, sounds, art or map files.

**Traps.** Both modes share the crowd, sounds and boards: a name used by both has clashed twice. A thumb held down through a replay must work at GO. A joiner must get the room's arena and rules. A small function made inside a loader keeps the loader's big arrays. After a match, THE CAGE's scene is still held (`fivessoak`, open).

**Quickest tests.** `PART=<part> node run.mjs saladui` / `fivesui` (parts in the first lines), `saladroom`, `saladlocker`, `fivesroom`. `node run.mjs fives` runs all fourteen that start with it: say `fives.test` for one.
