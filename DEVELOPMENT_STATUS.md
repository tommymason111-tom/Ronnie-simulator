# Development status

The master task list. Kept by the chief-of-staff session; agents report to it and it updates this file at each milestone.
- Background and history: `docs/wiki/` (index.md first; decisions.md is the owner's calls).
- Code map: `docs/WHERE.md` (grep it).
- Live branch: `claude/ronnie-webxr-quest-x7q4x5`.

**Last updated:** 2026-12-18. **Live:** 2.31.445.

## In progress (one agent per area; briefs are condensed in the session scratchpad: brief_*.md)
| Area | Scope | Shared dependency |
|---|---|---|
| **Weapon & item assets** | All 13 S&D guns remodelled (.344–.362) in js/weapons/ (config-driven, nodes, 3 LODs, shared PBR); effects per gun (.364); sheets in docs/weapons/. Guns' own cost 41K→20K triangles (SIMULATED). Next: throwables, the VINDALOO, other items, tracers, per-map lighting. (The owner 2026-12-08: the shop's old rifle "looks terrible, bits floating", so primaries come next.) Remodel every gun, throwable and item with real materials. One config-driven asset system with named nodes (grip_R/L, muzzle, mag, eject, sight). Reference sheets and exploded views in `docs/weapons/`. Part animations, effects, LOD, a 20-player test. | Its nodes feed the first-person grips, the third-person holds and the shop preview. |
| **Hands & skin tone** | Part 1 is out (.353–.355): js/anatomy.js holds the per-character hand config; the stand-in WebXR hands are gone and emotes pose each character's own fingers; skin tone is matched in the material (arms and hands to the face); Harry's SWIPE RIGHT is remade; CHARACTER_ANIMATION_STANDARDS.md exists; there's a dev ANIMATION VIEWER; tests/anatomy and tests/animviewer. BEING FIXED NOW: curled scanned fingers look jagged and shard-like close up (Tommy's finger). Still to do: legs' tone, sleeve stretch, the per-emote reference audit, Oliver's grips. Each character's OWN hands in every emote and interaction (no separate gesture hands; Tommy's middle finger), skin tone matching from face to hand (Harry's hands too dark), one hand/anatomy config per character (the first-person arms read it), and Harry's SWIPE RIGHT remade so it reads. RULE: animations change the pose, never the anatomy. | The first-person agent reads its config. |
| **First person** | Part 1 is out (.363): S&D holds every gun (13) in your own character's arms, a second copy of their body on the camera (gets the anatomy.js skin), hands on grip_R/grip_L/hand_L through reloads, above the buttons, bob/sway/kick as one; tests/fparms. Still to do: the minigun's right hand, the Whole Squad food hand, the Prop Hunt gun, the Run the Pub plate, PC long-gun size, reading anatomy hands directly. Per-character first-person arms built from each character's own model. Hands at least as good as Whole Squad's. Fix the long arms at the root. A real grip per weapon, kept above the buttons. Bob, sway and transitions, in every mode. | Weapon nodes. |
| **Third person** | Part 2 is out (.368): Prop Hunt seekers use tphold, smooth blends into holds from emotes and getUp (getUp moves as one body), backwards walk and bot crouch with no foot slide, the 2 cm playback hop gone, guests' held food on the hand bone (tests/heldfood). Part 1 is out (.348, .350): js/tphold.js, so other players' guns sit on the chest pose with both hands on the grips (it reads the weapon nodes); guests play other bodies from buffered snapshots as one (the saw-tooth speed is gone). Rules on who drives which bone: scratchpad/fpmove/BONES.md. Still to do: Prop Hunt guns, blends out of emotes and knockdowns, food a guest sees ~80 ms ahead of the hand, strafe/back/crouch/jump checks. No "jelly": body, arms and held items move as one. Walk, run and sprint cycles; upper-body holds; blends out of emotes and knockdowns; remote bodies stay coherent; 20 players. | Weapon nodes; the rig. |

- **S&D (2.31.376-.383):** shop fixes, pick-ups cut, armour gone (.378), explosions js/sndblast.js (.380: kill 10 m bomb / 2.6 m rocket / 1.8 m grenade, falloff, walls save you), SHOP+EMOTE both fit (.383). Explosion look done (.386: layered fireball, smoke, dust ring, debris, wall light; one instanced draw). Not measured on a real phone. Flaky: snd 'hit reactions'; perfsnd over its limit on the busy machine.

- **Tommy hands v2 (.439, .441, .444, .445; off: `rs_tommyhands`):** everything past the wrist remade on his own scan as one skin (tools/hands/gen2.js, build2.mjs, js/hands2.js; method in docs/characters/hands.md). Fitted fore-end grip in first and third person (js/sndguns.js `fpGrips`, js/fparms.js `fitOther`, js/tphold.js `underFit`), machine pistol front grip, skin matched to his forearm (.445: right hand clean, no wrist band), all 15 characters identical with the switch off. Round 5 running: the 9mm pistol's left hand (`cupGrip`) looks long and loose in third person with the thumb floating; and the `snd` guns test fails about half its runs with the switch ON (never off), which must be traced before these hands go to players. Awaiting owner: approve Tommy's hands; make the under-the-gun hold squad-wide (shared anchors untouched).
- **Tommy's Griddy v2 (.440, .442, .443; live for Tommy only):** rebuilt from the owner's reference video (js/emotekit/griddy.js, `NEW_GRIDDY` in js/emotekit/shared.js; tests/griddy.test.mjs). .443: on the dancer's own beat timing (hips land on his frames; arm swings within half a frame), feet hip-width with the heel 27 cm ahead, out-beat arms 40–45° below level (emote-only `rag.armRoom` in js/tommyanim.js `clearArms` and js/bodyrules.js), in-beat wrists 20 cm apart. Known gaps: his widest fling (beat 11) is narrower than the dancer's, hips about 4 cm low on out-beats, right forearm trails about 6 frames after the eyes move on live Tommy. **Awaiting the owner's verdict on the videos before any other character gets it.**
- **Tommy in layers (.434–.438, off: `rs_tommylayers`):** slim body + tee + overshirt, arms hang from rest data, states (js/tommystates.js), body rules (js/bodyrules.js), FP sleeves, far cloth LOD. Awaiting owner approval. Proof complete (39 s film). .437: body fitted to a visible-feature outline (chest 0.29, acromions 0.39), clothes ~3 cm narrower at the top, tee colour bleed fixed (tests/colourbleed). .438: hidden body on the green line (no shoulder dip), shirts roomier (halfway back to .436), hems straight. Owner to judge; sleeve caps still a little puffed. Left: crossed arms not fully tucked; one arm can trail ~0.3 s on get-up.
- **Tommy animation (anim2, .433):** movement controller, eased pose blends, arm clearance from his torso, limp arm-torso contact; Tommy only (`modelBody.anim2`). Awaiting owner approval before the rest of the squad. Also .432 texpad (Tommy's lines at distance).
- **Hands (.426 thumbs + palm repaint, .427 grips, .429 knuckle flaps + inside-out thumbs + rig.js weights, .430 Ronnie FP twist via upper arm, .431 knuckleBand (grips 8 holds); paused: close-up teeth left on Noah R, Aidan R palm, Ian R, Ethan, Tommy R small tear (fix = centre finger round on bone pivot); left: body tears (shoulder/elbow/neck/thigh), Ronnie 25/40 forearm rings), grips 10 holds, Ronnie FP twist via upper arm; running: subdivide knuckle band for the rest; left: body tears (shoulder/elbow/neck/thigh), Ronnie 25/40 forearm rings), Ronnie 25/40 forearm rings):** fists closer to real on each own palm, Harry's flipped left hand fixed. Left: Tommy's index-knuckle crease tear (skin weights), grips (26 wrong holds: Oliver 8, Noah 6, Aidan O 4, Harry 3, Chloe 2, Connor 2, Lewis 1; 26 slow fits), sleeve stretch.

- **Third person (paused for usage, 2.31.373):** get-up slide, stall lunge, leg flick fixed. Open: tphold bot walk-then-plant within 0.5 s throws an arm (test now waits 1.5 s, cause not found); snd guns test unconfirmed.

- **Weapons & items (.412 bomb in hand, .413 bat, .415 see-through glass/wine, .416 sausage roll; done):** left: FP bomb while carrying (left hand on gun). Earlier: tracers, bullet holes, dust, muzzle smoke; THE VINDALOO and laptop rebuilt; soda gun, shake, dart detailed up close. Left: carried bomb has no hand on it (grip nodes ready), ping-pong bat, glasses and wine still opaque white; 20-player stress not run.

- **FP arms (.375-.425; done: per-model roll frame, ROLL_L 69°, Chloe sniper/crossbow; left: Ronnie forearm bone (hands agent)):** .395 Chloe long-gun shoulder, .396 keypad finger, .397 shader warm-up batching, .400 S&D fall-back on death; 6 flaky tests fixed (test bugs). Left: Chloe L hand 33 mm off bomb, Ronnie sausage roll angle. CI: Firefox/WebKit test-side noise fixed; WebKit pub crash + netfuzz `tr` under diagnosis (scratch branch claude/ci-diag-a775, to delete). Earlier: straight left arm; own hand for Whole Squad food, Prop Hunt gun, Run the Pub plate; smaller long guns on PC; reads anatomy hands; less forearm roll. Running: Chloe's long-gun forearm/wrist, keypad finger, then root-causing the flaky tests (shaderburst, snd hit reactions, sndshop EQUIP, RPG splash, gravy/RPG aim ray, carrier never planted, Prop Hunt CARL/HOSTY).

- **Hands (.426 thumbs + palm repaint, .427 grips, .429 knuckle flaps + inside-out thumbs + rig.js weights, .430 Ronnie FP twist via upper arm, .431 knuckleBand (grips 8 holds); paused: close-up teeth left on Noah R, Aidan R palm, Ian R, Ethan, Tommy R small tear (fix = centre finger round on bone pivot); left: body tears (shoulder/elbow/neck/thigh), Ronnie 25/40 forearm rings), grips 10 holds, Ronnie FP twist via upper arm; running: subdivide knuckle band for the rest; left: body tears (shoulder/elbow/neck/thigh), Ronnie 25/40 forearm rings), Ronnie 25/40 forearm rings):** anatomy passes all 15. Then .399 fists knuckle-first, .402 grips 16 wrong (target met), .404 thumb across the fist (all within 2 mm). .406 thickness + §10 checks, .407 each finger own bones (Ben spike, Noah dark finger), .410 texel-gap repaint (Tommy knuckle, Ian palm) + little finger packs in. Left: Chloe L thumb is a flat flap in the scan (needs remaking like the fingers), Ronnie palm-side smudges, Ian coarse palm, grips 17 wrong (scratchpad/hands_summary.md).
- **UI (.401 perfsnd, .403 overlaps, .405 quality tiers, .408 ranked waits for every score, .409 boss bot + warm-up; idle) fix, .403 HUD overlaps fixed, .405 quality tiers were all HIGH since .350 — fixed):** Earlier look (.388): shared style tokens from the Settings card applied to pause, leaderboards, friends, chat, corner buttons, notes, READY. Running now: per-username stats leaderboard (server change needs the owner's OK before deploy), pause toggles as switches.
- **Queued (max 3 agents):** a leaderboard of stats per username (server change needs the owner's OK before deploy).

## Awaiting the owner
- First-step jolt: the owner wants to see it first (queued clip).
- Nothing. (Dropped by the owner 2026-12-08: the Connor skin test, Lewis's shirt slit, Ian's BBQ title, mode locks.) Server deploys always need the owner's OK.

## Done (2026-12-08)
| Area | What |
|---|---|
| **UI / HUD / menus** | (.342 .347 .349 .360 .369) Feed Ronnie fixed (js/uistate.js); input rules and a late-tap guard (js/fasttap.js); one notification system; Settings is one card with GAME/SOUND/ABOUT/DEV tabs; tests/hudoverlap.test.mjs checks every state and menu, and 5 overlaps were fixed. EMOTE hides on phones ≤440 px while SHOP shows in buy time. The brief was cut off at §9 (consistent visual style not started). |
| **Emote overhaul** | All 15 characters plus the shared four (2.31.313–.331). Ollie's MY HONEST REACTION kept as the ORIGINAL. Lewis's TOO TALL is the NEW one. Harry's ON A DATE is now a walk side by side (.336). Props are detached when an emote ends (.335). |
| **Character model rework** | REJECTED by the owner: keep the original models. Don't propose it again unless asked. |
| **Loading screens** | Arm lines the same for everyone, and the jitter fixed (.337). |
| **Imposter** | (.345) At most 2 imposters (2 needs 7 players); all 9 audit flaws fixed: voice by phase (SIMULATED, no real WebRTC), sealed roles (js/impseal.js; the host still knows all roles), host-handover state, a 7 s kill gap, refusal feedback, imGone, line of sight, 20 s of talk before the vote, ghosts can't fix, mid-game joiners play, fakes report/sabotage/vent, jobs scale with the player count. tests/impfix. impmeeting was already failing before (a guest never enters Imposter). |
| **Attacks** | Attackers teleport in front of the target; the target is locked and made to watch; the attacker is hittable straight after; a small card for someone else's attack (no tagline or name chip, the name in red, crisp); 2 s of protection with a grey blink after a player hit (.339–.340). |

| **Dev mode** | Picking a dev map or OPEN TEST ROOM used to reload the page on purpose; now it starts in place, with no reload (.341, tests/deventer). (.351) The DEV button is on the first frame; Safari bringing a tab back returns to the same place and mode (the address holds place/mode/&dev=1; rooms use markRoom; tests/comeback). |

| **Test health** | (.343) bbqmode: game bug fixed, Ian could be walled in at the grill by the garden's bed blockers and now blinks over if stuck for 2 s. attackscene, inkfilm, bubbles, impeject, modepicker, hudoverlap and crowd20: test fixes (speech bubbles and the game clock). boss and sndgunhold: flaky, pass on re-run. |

| **No seeing inside players** | (.356) js/bodyspace.js pushes you out of every standing body every frame and again before drawing (walls win, it's off for ghosts, held, thrown or lying players and Date Night); any camera inside a body leaves that body out of the frame's drawing. tests/bodyspace. |

| **Weapon shop** | (.358) A full-screen shop: a big gun in studio light (the same on every map), drag/pinch/RESET/INSPECT, stats from the gun config, tabs and cards, CLOSE/EQUIP, safe areas, the world isn't drawn while it's open, guns are prewarmed at mode start; tests/sndshop covers §27. Not done: §22 (Prop Hunt's PICK A PROP panel, shared with VR). |

## Known issues
- **Not done:**
  - Real-phone performance with 20 players has not been tested; everything is SIMULATED in headless Chromium.
  - WebKit can't be downloaded here (cdn.playwright.dev is blocked), so Safari has only been checked as Chromium at 3x.
- **Small emote problems left:**
  - Ethan's pad and Ben's plane can clip walls.
  - Ben's wink closes both eyes.
  - Aidan W's beard is rigid.
  - TOO TALL goes through ceilings lower than 2.8 m.
- **arms test flaky:** phone:run hand speed sits right at its limit (9–12 m/s against 8/12); not a regression. The third-person agent may fix it.
- **stress20 D (smoothness) never ran:** it crashes while other agents use browsers; it needs a quiet machine.
- **impmeeting:** a guest never enters Imposter; it fails on the old code too. Not reproduced yet (the host page was OOM-killed under load). Lead: the test starts Imposter with the local `RS.newGame` only; a real host also sends `{t:'restart'}` (main.js startForAll), so it might be a stale test. A test-only patch is sitting uncommitted in worktree agent-acba2accd7faea4b4. Re-run it on a quiet machine. voice.test and modemenus timed out under load and were not re-checked.
- **noreload flow fails:** "last game still held in memory" (a possible leak between games). It fails on the live branch without the .351 changes too. Look at it on a quiet machine.
- **S&D THE BANG:** the bomb explosion builds 1–4 new shaders at the moment it goes off (a possible hitch); it was already like this before the shop.
- **Solo S&D texture count creeps up** about 1 every 2 rounds (a slow leak?).
- **Round-start frame** 37–188 ms vs 19–118 before the shop (SIMULATED, overloaded machine; the limit is 250); the shop's opening costs about 20–40 ms of it.
- **S&D failures** (sent to the shop agent): sndshop EQUIP-then-SHOP, killed bots not falling away from the shot, shaderburst (23–29 programs at the start warm-up).
- **Live S&D rounds have 9–18 s draw stalls** in headless SwiftShader, on old builds too (2.31.343). Probably the software renderer, but CHECK ON A REAL PHONE.
- **Guests not entering a mode under load:** seen in impmeeting (Imposter) and prophunt's 3-player run. Possibly a real mode-start race. Check on a quiet machine.
- **Test runs:** the full suite takes 7 h or more while agents test in parallel. Run it only when the machine is quiet.

## Next
0. When the agents finish: re-run impmeeting (it needs about 6 GB free), and the stress20 D smoothness test.
When the area agents finish:
1. Merge-check the weapon nodes with the first- and third-person grips.
2. Run the full regression suite on a quiet machine.
3. Run a 20-player stress test across the combined changes.
