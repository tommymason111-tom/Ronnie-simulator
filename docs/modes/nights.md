# 5 NIGHTS AT THE OYSTERFLEET (`nights`)

Five nights alone in the pub, twelve till six. Mechanical bar staff wander, this year's and last year's. No doors: a mask, a torch, a light each side, twelve cameras and a tune to keep wound. One player. Not live yet.

**The owner's calls**
- "Should play like fnaf 2" (2027-01-01, over the first build's FNAF 1 rules): the rules, with where each came from, are `docs/nights.md`.
- Every jump is a scream, all ten: mouth wide open throughout, eyes on you and then both straight up, never to the side. The smirk is only for when they're near you, and spreads the longer they stay (2027-01-02, over the mix of three before it). `FACE`, `UPWARD` in `scare.js`, `smirk` in `near.js`.
- You sit where the DJ booth is, looking down the pub: bar on your left, toilets on your right, kitchen and restaurant ahead on the right, conservatory straight on, gambling room ahead on the left (2027-01-02). In the real pub, no office, no stage: they start behind the bar.
- CAM 11 is BEN'S KITCHEN, the pub's own. The gold one is real gold. They come as bodies walking, never a picture getting bigger (2027-01-02).
- Mouths that open at their own lips, eyes like their real ones, then, having seen the jumps: "Less distortion and no colour changes": their own faces in their own colours (2027-01-01).
- They're real friends: kind jokes, no blood. Never more than three flashes a second. A warning comes first.
- No new voices without a yes. The calls are words with a mutter: six calls, 29 lines, 2,783 letters (`CALLS` in `words.js`).

**Files** (`js/nights/`)
- `sim.js`: the rules alone, no three.js. `hand.js`: a steady player for tests. `plan.js`: every place, camera, stand and light. `index.js`: the match and its screens' order. `hud.js`, `words.js`: what's on the glass.
- `intro.js`: THE INTRO (the owner, 2027-01-02): two minutes, drawn live, after the warning and from INTRO on the title; SKIP ends it. An old advert in daylight, clips of a busy night, a regular who pesters Aidan O (his finger's put where it lands: `touch` in `guest.js`) and is dragged off on his back (`heel`), filmed from round a corner (`wall` in `view.js`'s SCREEN, 0 everywhere else), then the same rooms dark. `SAY` who says what, `CUTS` which camera when (never the same one twice), `DO` what a customer does. Customers `guest.js` (they move like people), the staff `robot.js` (like machines), both off real recordings. How it's all made: `docs/nights.md`, THE INTRO.
  - To look at it: `SMALL=1 OUT=x.jpg node tools/nights/play.mjs intro 0 94 40` (a sheet), or `intro` alone for the film. The staff are drawn in full, except well back in the five busiest shots (`ROUGH`: `middling()` there, or it's over 500k triangles). Tests: `PART=intro`, and `PART=reel` (what it holds in memory as it runs: three places at a time, and only who's wanted).
- `view.js`: each view is one baked picture with its depth, and only the people and moving things are drawn over it: about 3 draws. `folk.js`: the four and Balloon Dylan (bones, soft mouth, eyes, `lip` and `warp` for faces going wrong). `stout.js`: the face pint on Aidan O's plate (it must never leave the picture: `near.js` stands them so). `near.js`: how they come up to you (a recorded walk in `walk.js`, a hand round the post, both hands on your table) and the smirk. `scare.js`: each jump (`HOW` each comes, `FACE` its scream). `bits.js`: the old game in the quiz machine. `props.js`, `sound.js`, `synth.js`.
- Made beforehand (`tools/nights/`): `build.py [who]` makes `assets/nights/<who>.bin` (`cook.py` clothes, Lewis's towel; `card.py` Ronnie's card machine and the hand round it: posed by `CARD` in `folk.js`, its screen turned to somebody by `ask`; **hands and arms come off the game's new bodies**, `assets/squad/<who>_body.glb`, by `body.py`: finger joints, nails, a hand shut round a solid (`closed`); everything from the neck up is still `<who>_rig.glb`, because the new files' heads sit a few millimetres over and the mouth and eye cuts miss). Fingers bend live at three joints each (`FINGERS` in `folk.js`; `fing: [left, right]`, 0 easy, 2 a fist, -0.3 flat). A bent arm's sleeve goes round the elbow in the same place: `sleeve()` (the outside of the bend stays round) and `forearm()` (a turned wrist twists the whole forearm, not the elbow); `bake.mjs <views>` the pictures, from `set.js` (what's added to the pub). **Bake the conservatory only once `claude/oysterfleet-map` is in:** its flat ceiling is in the pictures, but `js/levels/pub.js` here is the live one (glass roof), so no other mode changes; `play.mjs` films of the real match with its sound (`scare oldlew`, `night 2 night2 11 0-5,92-118`); `plan.mjs` the plan; `look.mjs` a page for trying a pose.

**Traps**
- It's played in `levels/den.js`, not the pub, so `main.js` mustn't fetch the pub's saved shapes for it (90 MB; `nights.test.mjs` says so if it does).
- Move anything in `plan.js` or `set.js` and the views that see it need baking again (several minutes each; run it in the background).
- The game's memory sweep drops textures it doesn't know: ours go through `mine()` in `folk.js`, or the backgrounds turn black.
- Eyes, lips and gums take their colours from each one's own picture (`front()`, `eyepic()` in `build.py`; the eye is `<who>_e.webp`). Lit close to from the side, skin shading with a red edge looks like blood: keep the wrap in `folk.js` even.
- To check a face against the real model: `python3 tools/nights/asis.py`, then `close.js` through `look.mjs`. Keep the head near level in a stare or the lids hide the pupils.
- `FACE` in `build.py` is each one's lips and eyelids, measured off their own model. A new head means measuring again.
- Everything round the seat hangs off `SEAT` in `plan.js`: move that, not the numbers.
- Your head moves a few centimetres (`drift`), and the picture is searched again from where it is (`lean` in `view.js`), so near things slide over far ones. The lamp named by `by` throws the shadows.
- The camera id `stage` is the one behind the bar.
- There are four bodies. Everybody else is a `twin()` of one (same shape and pictures, own pose). `CAST` in `sim.js` has who's whose.

**Quickest tests.** `nightsim` (the rules, no browser; `N=60`). `nights` with `PART=ui`, `PART=night`, `PART=touch`, `PART=between` (the dreams, the quiz machine) or `PART=scares` (`WHO=lewis` for one). Not with a bake running: they time out.
