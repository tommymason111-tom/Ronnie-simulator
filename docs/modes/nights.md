# 5 NIGHTS AT THE OYSTERFLEET (`nights`)

Five nights alone in the pub, twelve till six. Four mechanical bar staff wander. You've a shutter and a light each side, the cameras, and not enough electric. One player. Not live yet.

**The owner's calls**
- "Should play exactly the same" as the original: the rules, with where each came from, are `docs/nights.md`.
- No office: you sit at a table in the open in the real pub, with things put round you. No stage: they start behind the bar (2027-01-01).
- Mouths that open at their own lips, eyes like their real ones, then, having seen the jumps: "Less distortion and no colour changes" (`LESS` in `scare.js`): their own faces in their own colours (2027-01-01).
- They're real friends: kind jokes, no blood. Never more than three flashes a second. A warning comes first.
- No new voices without a yes. The calls are words with a mutter: five calls, 26 lines, 2,452 letters (`CALLS` in `words.js`).

**Files** (`js/nights/`)
- `sim.js`: the rules alone, no three.js. `hand.js`: a steady player for tests. `plan.js`: every place, camera, stand and light. `index.js`: the match and its screens' order. `hud.js`, `words.js`: what's on the glass.
- `view.js`: each view is one baked picture with its depth, and only the people and moving things are drawn over it: about 3 draws. `folk.js`: the four (bones, soft mouth, eyes, `lip` and `warp` for faces going wrong). `scare.js`: each jump. `props.js`, `sound.js`, `synth.js`.
- Made beforehand (`tools/nights/`): `build.py [who]` makes `assets/nights/<who>.bin`; `bake.mjs <views>` the pictures, from `set.js` (what's added to the pub); `film.mjs` the films; `plan.mjs` the plan; `look.mjs` a page for trying a pose.

**Traps**
- Move anything in `plan.js` or `set.js` and the views that see it need baking again (several minutes each; run it in the background).
- The game's memory sweep drops textures it doesn't know: ours go through `mine()` in `folk.js`, or the backgrounds turn black.
- `FACE` in `build.py` is each one's lips and eyelids, measured off their own model. A new head means measuring again.
- The camera id `stage` is the one behind the bar.

**Quickest tests.** `nightsim` (the rules, no browser; `N=60`). `nights` with `PART=ui`, `night`, `touch` or `scares` (`WHO=lewis` for one). Not with a bake running: they time out.
