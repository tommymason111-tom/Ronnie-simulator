# How the people at the Astro move: for KICK ABOUT's proper bodies

**They're used now:** `js/fives/doing.js` puts these on `js/fives/folk.js`'s people (see `docs/kickabout/people.md`, WALKING, SITTING AND THE REST).

`js/levels/acts.js` (no three.js in it). 55 movements, each a few keyed poses with holds between, and the sums that turn a pose into every bone's turn. Made by hand: nobody's recordings. Nothing in the game uses them yet: they're waiting for the bodies.

**Putting them on a body**
1. Where its joints are: a copy of `BODY` with your own numbers (metres, stood up straight, arms straight down, feet ahead; x to their left, y up, z ahead). `fore`, `hand`, `shin`, `foot` are lengths, `palm` is the wrist to the middle of the palm.
2. Either every frame: `solve(pose(ACTS[name], t, P), BODY, O)`, then `O.q[bone]` is the turn from that straight-down pose, in the person's own axes (**not** against the parent bone: times the parent's turn undone for that), and `O.at.hips` is where the hips go. Or ahead, for the chip: `bake(name, BODY, 30)` gives all of it: `q` (n pictures x 19 `BONES` x 4), `root`, `grip` (fingers, left then right: thumb, first, the rest, 0 to 1) and `eyes` (round, down, shut, mouth open).
3. If your rest pose isn't arms straight down, undo that first: a T-pose's upper arm is turned 90 degrees already.
4. `O.fore*` has half the forearm's roll. Give a twist bone by the wrist the other half, if there is one.
- **The list's names:** `which(q)` (`q` from `cast.js`) -> [the body's movement, the arms' over the top]. `FOR` and `TOP` are the tables. `null` there isn't made yet: `turn`, `stand wall`, `stand toes`, `sit edge`, `stretch`, `near lean`, and over the top `bag`, `lead`, `smoke`, `counter`, `stop`, `shoulder`. Leave those out of a body's `moves`, so the light body does them.
- **Over the top of a stand, a walk or a sit:** `top(P, Q, ACTS[name], w)`, `w` eased 0 to 1 over 0.5 s, and back over the last 0.6. Only what that movement moves changes. `mirror(Q)` first for the other hand, or somebody stood on their right (`talk` and `listen` turn to the left).
- **Walking:** `walk` 1.3 m for two steps in 1.06 s, `walk 2` 1.16, `walk slow` 0.92, `walk pockets` 1.18, `jog` 1.7 in 0.71. All on the spot: move them `step` metres a time through and the feet stay put. Any other length of step: `stride(P, phase, step, o)`.
- **Following the ball:** one `G = {}` each, `gaze(G, yaw, down, dt, late)` with where the ball is from straight ahead in degrees, then `follow(P, G)`. Eyes, then head, then shoulders; a small touch doesn't turn a head. Give everybody their own `late`, 0 to 1. It wants working out as it goes, so it can't be baked: turn the neck, head and chest by it after.
- **Never two in time:** start loops at `q.v` seconds in and play them at `q.rate` (0.94 to 1.06). For a goal, 0 to 0.5 s late each, and not all the same one.

**What's in their hands** (`hold`: left, right): `tea` (the cup stands along the thumb), `phone` (both hands, on its side), `phone1`, `brolly`. Where: `O.palmL / R`, a little out along `O.nL / R` (the way the palm faces).

**Two together:** `hug`, face to face 0.42 m apart, both start at once (it's made for two the same height). `carry child` with `ride` on top: the child is 0.62 of the size, sat behind the neck.

**What it holds to:** shoulders, elbows, forearms, wrists, knees, necks and backs inside what a real one does; no arm in a chest or a head; no jolts; no feet sliding; loops still for about half the time or more and ending as they began. `tests/acts.test.mjs` checks every one, 30 pictures a second, and each over eight stands and the walk. `ACT=sip` for one. The chest it checks against is 0.35 m wide and 0.24 deep: a fatter coat wants `BODY` and that changed.

**Looking at them:** `node tools/acts/look.mjs out.jpg sip 10` (ten a second, front and side), or `all`. The jointed figure's only for that.

**Not looked at on a real person yet.** Hands on heads, folded arms and the hug are the ones to check first: they depend most on how thick the body is.
