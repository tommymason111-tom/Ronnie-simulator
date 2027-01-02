# 5 NIGHTS AT THE OYSTERFLEET (`nights`)

Five nights alone in the pub, twelve till six. Mechanical bar staff wander, this year's and last year's. No doors: a mask, a torch, a light each side, twelve cameras and a tune to keep wound. One player. Not live yet.

**The owner's calls**
- "Should play like fnaf 2" (2027-01-01, over the first build's FNAF 1 rules): the rules, with where each came from, are `docs/nights.md`.
- The jumps' faces: a mix of the stare, the grin and nobody home, with eyes, teeth and mouths that match the models (2027-01-01). Not the dropped jaw or the snarl. `FACES` in `scare.js`, one line; `docs/nights/faces2.jpg`.
- No office: you sit at a table in the open in the real pub, with things put round you. No stage: they start behind the bar (2027-01-01).
- Mouths that open at their own lips, eyes like their real ones, then, having seen the jumps: "Less distortion and no colour changes": their own faces in their own colours (2027-01-01).
- They're real friends: kind jokes, no blood. Never more than three flashes a second. A warning comes first.
- No new voices without a yes. The calls are words with a mutter: six calls, 29 lines, 2,783 letters (`CALLS` in `words.js`).

**Files** (`js/nights/`)
- `sim.js`: the rules alone, no three.js. `hand.js`: a steady player for tests. `plan.js`: every place, camera, stand and light. `index.js`: the match and its screens' order. `hud.js`, `words.js`: what's on the glass.
- `view.js`: each view is one baked picture with its depth, and only the people and moving things are drawn over it: about 3 draws. `folk.js`: the four (bones, soft mouth, eyes, `lip` and `warp` for faces going wrong). `scare.js`: each jump (`HOW` each comes, `FACES` what they wear). `bits.js`: the old game in the quiz machine. `props.js`, `sound.js`, `synth.js`.
- Made beforehand (`tools/nights/`): `build.py [who]` makes `assets/nights/<who>.bin`; `bake.mjs <views>` the pictures, from `set.js` (what's added to the pub); `play.mjs` films of the real match with its sound (`scare oldlew`, `night 2 night2 11 0-5,92-118`); `plan.mjs` the plan; `look.mjs` a page for trying a pose.

**Traps**
- Move anything in `plan.js` or `set.js` and the views that see it need baking again (several minutes each; run it in the background).
- The game's memory sweep drops textures it doesn't know: ours go through `mine()` in `folk.js`, or the backgrounds turn black.
- Eyes, lips and gums take their colours from each one's own picture (`front()`, `eyepic()` in `build.py`; the eye is `<who>_e.webp`). Lit close to from the side, skin shading with a red edge looks like blood: keep the wrap in `folk.js` even.
- To check a face against the real model: `python3 tools/nights/asis.py`, then `close.js` through `look.mjs`. Keep the head near level in a stare or the lids hide the pupils.
- `FACE` in `build.py` is each one's lips and eyelids, measured off their own model. A new head means measuring again.
- The camera id `stage` is the one behind the bar.
- There are four bodies. Everybody else is a `twin()` of one (same shape and pictures, own pose). `CAST` in `sim.js` has who's whose.

**Quickest tests.** `nightsim` (the rules, no browser; `N=60`). `nights` with `PART=ui`, `PART=night`, `PART=touch`, `PART=between` (the dreams, the quiz machine) or `PART=scares` (`WHO=lewis` for one). Not with a bake running: they time out.
