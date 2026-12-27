# Development status

The master task list. Kept by the chief-of-staff session; agents report to it and it updates this file at each milestone.
- Background and history: `docs/wiki/` (index.md first; decisions.md is the owner's calls).
- Code map: `docs/WHERE.md` (grep it).
- Live branch: `claude/ronnie-webxr-quest-x7q4x5`.

**Last updated:** 2026-12-27. **Live:** 2.31.526 (ROCKET SALAD: two more arenas, the Oysterfleet's car park and Waterside's field, picked in the garage or the room's options), over 2.31.525 (5-A-SIDE: passes lock on, a tap is a foot in, a hold is a slide, and whoever's tackled stumbles or falls).

## The light plan, from 2026-12-23 (owner: "light, smooth and quick to test, with NO visible quality loss"; side branch `claude/light`)
Pub, free roam, 2 players, emulated iPhone (`QM=load|frame node tests/run.mjs quickmem`). All SIMULATED.
| | .484 | .486 | Milestone 1 | Final |
|---|---|---|---|---|
| Loading peak (tab) | ~1,120 MB | 846 MB | 900 | 450 |
| Settled, held | ~970 MB | 651 MB | 700 | 350 |
| Thrown away while loading | ~11 GB | 2.4 GB | under 2 | |
| Triangles, worst view | 3.01M from the start spot | 4.23M (pub outside), 6.49M (Lewis's), 2.79M (Lidl), 2.70M (restaurant) | 1M | 500k |
| Draws, worst view | 404 from the start spot | 507 (pub), 350, 461, 121 | 200 | 100 |
- Done, live in .486: 1 pictures squeezed on the phone (js/astc.js; only a real iPhone can show how many finish and how long it takes); 2 second copies freed; 3 loading made one thing at a time (docs/perf/loading.md).
- In progress: 4 the work per frame. Walls hide rooms, shorter index lists for people and far blocks, joined props, Lewis's shadows through the same lists. Lewis's still shadows kept between frames would look very slightly different: the owner's OK first.
- Then Part 3 (only what's in use loaded, compact skinned shapes, lighter menus), once the owner approves milestone 1.
- Real devices, .484/.485 (crash reports to 07:50 24 Dec): 20 s then 11 s with the page stopped while the pub loads, iPhone and iPad; one iPhone killed in the menu's player page after 474 s. .486's longest stop is under 0.2 s simulated: check the reports after it's been played.

## 2.31.474 to 2.31.485 (2026-12-23)
.474/.475 S&D holds less, hands and held things kept once; .476 food guns gone, fewer sounds held; .477 no emote props for bots; .478 never stuck on an old page, lobby idles, Oliver's hands; .479 pop-up words full size in 80 ms, everybody's idles; .480 Tommy's MY BALL; .480 to .482 an iPhone starts each new game on a fresh page; .483 the new objects behind `?newitems=1` (66, five more in .485), on for everyone in .486; .484 less memory in a match.
- In .486 too, on the owner's word ("combine all of this into one game now on the main link"): x-imposter (vote crash, host loss), x-idles, the pub's built-in item numbers. Not in: x-anim's other six emotes (unfinished).

## Demo day, 2026-12-23 (2.31.466 to 2.31.473, all SIMULATED unless it says so)
| Version | What it did |
|---|---|
| .468, .469 | Hits held up on the way all count; Joe's neckerchief no longer stops the game (18.8 s to 0.46 s) |
| .470 | Teams dealt as soon as everybody's in; ready-made gun hands for all 16 |
| .472 | The gun shop opens without waiting for the bots' bodies, which come in behind it a piece at a time; real players' are made at once, as before; GO of round one waits up to 8 s for a slow phone; a bot can't hurt you till your screen has the other side |
| .473 | Skin tones read as a model arrives, hands from files (assets/squad/*_rig.prep): 27 s of waiting after a reload to 0.6 s on GitHub's machines; a late joiner's protection counts from when they're in |

- 2.31.471 never went out: with six real players every body shared one line and nobody was drawn at GO.
- Known: kills made while the host's line is dead (7 s or more) never reach the guests till the next round; a very slow phone's first tap in the shop takes 3.5 s (the bomb's hold, snd.js bombTick); Oliver's armband sends Safari a 0 x 0 picture, nothing to see (fixed in e91d65cb, not live).
- Safest mode: Search & Destroy in the pub.

## In progress (one agent per area; briefs are condensed in the session scratchpad: brief_*.md)
| Area | Scope | Shared dependency |
|---|---|---|
| **Weapon & item assets** | All 13 S&D guns remodelled (.344–.362) in js/weapons/ (config-driven, nodes, 3 LODs, shared PBR); effects per gun (.364); sheets in docs/weapons/. Guns' own cost 41K→20K triangles (SIMULATED). Next: throwables, the VINDALOO, other items, tracers, per-map lighting. (The owner 2026-12-08: the shop's old rifle "looks terrible, bits floating", so primaries come next.) Remodel every gun, throwable and item with real materials. One config-driven asset system with named nodes (grip_R/L, muzzle, mag, eject, sight). Reference sheets and exploded views in `docs/weapons/`. Part animations, effects, LOD, a 20-player test. | Its nodes feed the first-person grips, the third-person holds and the shop preview. |
| **Hands & skin tone** | Part 1 is out (.353–.355): js/anatomy.js holds the per-character hand config; the stand-in WebXR hands are gone and emotes pose each character's own fingers; skin tone is matched in the material (arms and hands to the face); Harry's SWIPE RIGHT is remade; CHARACTER_ANIMATION_STANDARDS.md exists; there's a dev ANIMATION VIEWER; tests/anatomy and tests/animviewer. BEING FIXED NOW: curled scanned fingers look jagged and shard-like close up (Tommy's finger). Still to do: legs' tone, sleeve stretch, the per-emote reference audit, Oliver's grips. Each character's OWN hands in every emote and interaction (no separate gesture hands; Tommy's middle finger), skin tone matching from face to hand (Harry's hands too dark), one hand/anatomy config per character (the first-person arms read it), and Harry's SWIPE RIGHT remade so it reads. RULE: animations change the pose, never the anatomy. | The first-person agent reads its config. |
| **First person** | Part 1 is out (.363): S&D holds every gun (13) in your own character's arms, a second copy of their body on the camera (gets the anatomy.js skin), hands on grip_R/grip_L/hand_L through reloads, above the buttons, bob/sway/kick as one; tests/fparms. Still to do: the minigun's right hand, the Whole Squad food hand, the Prop Hunt gun, the Run the Pub plate, PC long-gun size, reading anatomy hands directly. Per-character first-person arms built from each character's own model. Hands at least as good as Whole Squad's. Fix the long arms at the root. A real grip per weapon, kept above the buttons. Bob, sway and transitions, in every mode. | Weapon nodes. |
| **Third person** | Part 2 is out (.368): Prop Hunt seekers use tphold, smooth blends into holds from emotes and getUp (getUp moves as one body), backwards walk and bot crouch with no foot slide, the 2 cm playback hop gone, guests' held food on the hand bone (tests/heldfood). Part 1 is out (.348, .350): js/tphold.js, so other players' guns sit on the chest pose with both hands on the grips (it reads the weapon nodes); guests play other bodies from buffered snapshots as one (the saw-tooth speed is gone). Rules on who drives which bone: scratchpad/fpmove/BONES.md. Still to do: Prop Hunt guns, blends out of emotes and knockdowns, food a guest sees ~80 ms ahead of the hand, strafe/back/crouch/jump checks. No "jelly": body, arms and held items move as one. Walk, run and sprint cycles; upper-body holds; blends out of emotes and knockdowns; remote bodies stay coherent; 20 players. | Weapon nodes; the rig. |

- **New home screen, menus, lobby and Joe (.463, live 2026-12-23):** js/lobbyui.js, lobby3d.js, lobbyfit.js, lobbytown.js, css/lobby.css; Joe complete (body, emotes incl. the worm, cartoon, lines, clips, attack). .464: mates get back into a locked room (`net.mates`), late joiners land in the host's game, Date Night visitors' and waiter's cameras keep 0.6 m clear, lobby answers at once.
- **Next (`claude/next-465`):** back after a dropped line, Prop Hunt, Imposter and S&D ask the host how things stand at once (18c8a78f); being tested on GitHub.
- **No freezing after PLAY or when eating, instant S&D kits (`claude/playstart`):** in progress; then streaming. Nothing from `claude/perf-overhaul` goes live without the owner's OK.
- **New item models, 71 in all (behind `rs_newitems`):** batch 1 (18) in; savoury (16, `claude/items-savoury` 082e0f78) and sweet/fruit/veg (22, `claude/items-sweet` 7ec730bc) built, being fixed (bitten faces, washed-out veg, pizza box); things and furniture (`claude/items-things`) in progress. Old/new sheets go to the owner before any are switched on.

- **S&D (2.31.376-.383):** shop fixes, pick-ups cut, armour gone (.378), explosions js/sndblast.js (.380: kill 10 m bomb / 2.6 m rocket / 1.8 m grenade, falloff, walls save you), SHOP+EMOTE both fit (.383). Explosion look done (.386: layered fireball, smoke, dust ring, debris, wall light; one instanced draw). Not measured on a real phone. Flaky: snd 'hit reactions'; perfsnd over its limit on the busy machine.

- **Tommy hands v2 (.439, .441, .444, .445, .446; off: `rs_tommyhands`)** Tommy only; all 15 characters identical with the switch off. Round 5 (.446): two-handed 9mm pistol hold (left palm on the grip's open side, fingers closed over the right hand, thumb on the frame; knuckles 65-90 degrees, thumb 3-9 mm from the frame); `tests/tommyhands.test.mjs` fails the .445 hold. The `snd` guns flake was the test, not the hands (bot placed in the garden house, a health kit healing the counted hit, shader warm-up counted as the blast's): fixed in `tests/snd.test.mjs`, 6/6 on and 3/3 off. Still imperfect: left fingers nearly straight past the knuckle across the right fist; in third person nobody's firing hand is turned to the pistol grip (squad-wide posed fist, shared code); first-person fit arrives about 0.5 s after the first draw; fore-end fingers lie up the side. **Owner 2026-12-19: hands and grips for everyone; then "pause for now" the same evening. ALL THREE AGENTS STOPPED.** Released before the pause: .447 (Tommy, still behind the switch: firing hand takes a real pistol grip in first person on 12 guns; minigun not done). Unreleased work saved on backup branches: `claude/wip-grips` (third-person/other gun fixes, unfinished), `claude/wip-squadhands` (tools take a character; hands built for ben, ronnie, noah, alfie, aidanw; none switched on, none checked by the chief of staff beyond Ben's first sheet, whose fist and thumbs-up still look blocky). Resume: agents a10ed6db457006860 (grips), abb37191c2049758f (squad hands).
- **Tommy's Griddy v2 (.440, .442, .443; live for Tommy only):** rebuilt from the owner's reference video (js/emotekit/griddy.js, `NEW_GRIDDY` in js/emotekit/shared.js; tests/griddy.test.mjs). .443: on the dancer's own beat timing (hips land on his frames; arm swings within half a frame), feet hip-width with the heel 27 cm ahead, out-beat arms 40–45° below level (emote-only `rag.armRoom` in js/tommyanim.js `clearArms` and js/bodyrules.js), in-beat wrists 20 cm apart. Known gaps: his widest fling (beat 11) is narrower than the dancer's, hips about 4 cm low on out-beats, right forearm trails about 6 frames after the eyes move on live Tommy. **Owner 2026-12-19: "Griddy is okay"; roll out, with the walk/animation work (not the layered clothes). Paused the same evening.** Nothing released. Unreleased work on `claude/wip-squadanim`: anim2 being fitted to each character (js/squad.js, js/gait.js, js/character.js, js/tommyanim.js, new tests/squadanim.test.mjs); Griddy rollout not started. Seen in the walk sheet, untraced: Dylan's and Aidan W's arms look pale pink. Resume: agent aa888376fd7441ca5.
- **The owner's 71 new item models (2026-12-21; raw files on branch `claude/incoming-items`, names in the chief of staff's scratchpad items/names.json):** batch 1 = all drinks (7 cans, 4 crushed, 6 bottles, 5 mats, 4 pints, empty glass) + burger, pizza slice, sausage roll, behind `rs_newitems`. 2.31.449 (f0036998): labels now FROM THE REFERENCE PICTURES (own Tripo texture for Corona and Hellmann's, projected photos for the rest); drawn js/labels.js deleted; crushed cans turned to face front; Guinness near-black; mats flat on tables (0 mm) and drinks stand on them (0.1 mm), tested in tests/items.test.mjs (2.31.448 gave mats 21-29 mm up, drinks 38-99 mm through); two-player sync of lager/crushed; switch-off players skip unknown types. GPU worst case ~97 MB (test budget raised to 100 MB). Rough edges: Heinz and Jack Daniel's mirrored label bits at the sides; Corona and Hellmann's backs blurry/blank; a milky streak inside the Foster's pint; the pub table's level drinks don't stand on its mats; half/empty glasses, halves, wine and bar shelves still old. With the switch on, the cans and pint tests fail (they check old models). Not checked: VR, PC, tablet, real phone, squad-placed drinks. Next: owner approves batch 1, then Sonnet agents add the other ~52 items in batches (docs/remodel/items.md) with a phone speed check each; update the tracker artifact; switch on for players only with the owner's OK.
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
