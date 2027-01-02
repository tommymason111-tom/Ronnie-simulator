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
- `intro.js`: THE INTRO (the owner, 2027-01-02), just under two minutes, drawn live, after the warning and from INTRO on the title; SKIP ends it. An old-style commercial in daylight (`old` in `view.js`'s SCREEN; the `jingle` in `synth.js`), each of the four saying hello in a different room, customers about; a regular (Trev) who won't leave Aidan O be, Aidan's smile going by inches; then, dead cut, what somebody filmed (Aidan dragging him into the back room, held in one hand); the same rooms dark; your seat. `SAY` is who says what and when, with the words on the screen.
  - Its rooms: `DAYS` in `plan.js`, baked with `DAY=1 node tools/nights/bake.mjs dfloor,dbar,dcons,drest,dback` (sun, sky, chairs down). They're let go of as it passes them.
  - Its customers (made-up people, not the squad: the owner): `guest.js` draws them, two poses at a time. Made by `tools/nights/people/`: `punters.py` (who they are; it's KICK ABOUT's people workshop, still on its own branch, `claude/waterside-grounds`, with the MakeHuman CC0 data, `WORKSHOP=` and `MH=`), then `poses.py` (their poses, `POSE`) writes `assets/nights/intro/<id>.pz` and `.jpg`. Its voices: `python3 tools/nights/intro_voice.py` (ElevenLabs library voices, never the real people's; the robots' have a light machine filter, `BOT`).
  - To look at it: `node tools/nights/play.mjs intro 0 94 40` (a sheet, a picture every 40 frames), or `intro` alone for the film. Test: `PART=intro`.
- `view.js`: each view is one baked picture with its depth, and only the people and moving things are drawn over it: about 3 draws. `folk.js`: the four and Balloon Dylan (bones, soft mouth, eyes, `lip` and `warp` for faces going wrong). `stout.js`: the face pint on Aidan O's plate (it must never leave the picture: `near.js` stands them so). `near.js`: how they come up to you (a recorded walk in `walk.js`, a hand round the post, both hands on your table) and the smirk. `scare.js`: each jump (`HOW` each comes, `FACE` its scream). `bits.js`: the old game in the quiz machine. `props.js`, `sound.js`, `synth.js`.
- Made beforehand (`tools/nights/`): `build.py [who]` makes `assets/nights/<who>.bin`; `bake.mjs <views>` the pictures, from `set.js` (what's added to the pub); `play.mjs` films of the real match with its sound (`scare oldlew`, `night 2 night2 11 0-5,92-118`); `plan.mjs` the plan; `look.mjs` a page for trying a pose.

**Traps**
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
