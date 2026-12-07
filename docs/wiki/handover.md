# Handover: picking the work back up in a new session (2026-12-04)

Start a new session on this repo and type `/chief-of-staff`. CLAUDE.md, docs/WHERE.md and this wiki carry everything; the game's code and git history are the rest. Live game: 2.31.82 on `claude/ronnie-webxr-quest-x7q4x5`.

## Paused when the weekly limit hit (2026-12-04; resets 2026-12-06 16:00 UTC)
AAA review round 3 scored 4.6/10 (effects 3.0, post 3.7, materials 4.6, lighting 4.8, models 4.8, characters 5.0, UI 6.3; worst scenes beer garden 3.6, Lidl inside 4.0, bedroom 4.0, conservatory 4.2; shots in the old session's scratchpad, gone). Three fix agents stopped part-way; their unfinished work is on these local branches (only in this container: if it's gone, redo the briefs):
- `worktree-agent-a7f9dad42cf9a15e0`: glow/bloom on lights (js/quality.js; off on Quest) and better eating effects (rounded food-coloured crumbs, sauce splat, outlined score pop; js/fx.js Crumbs, js/juice.js).
- `worktree-agent-a290eed80b6111ce0`: beer garden gazebo light + hedges; Lidl inside (ceiling light panels, floor sheen, fuller shelves); conservatory sun through the glass; baked light pools (kit.js bakeLight/bakeAO); bedroom rug and props; real paintings in the pub's picture frames. Was at the bedroom (items 4–5).
- `worktree-agent-a71aa50718bc4fdff`: attack card out of the phone's middle 30–70% (attackfx.js); fuller receipt (awards stats); VR wrist HUD inset; bigger speech text; camera not clipping into the boss; livelier bodies. Was waiting on hudlayout.
After them: a fresh AAA review round 4.

## New request (2026-12-04)
- Loading screens: much cleaner, with less text. Only: LOADING, the map name and the game mode name, plus the place's animated art and the pint bar (js/loadart.js, the #loadscreen markup in index.html). Drop the chips (Buy guns / Plant or defuse / ...), the step row (THE SQUAD / THE PLACE / THE FOOD / GO!) and the long tips. Add one funny random line at the bottom, Minecraft-splash-style (a different short joke each load, in the game's style about Ronnie and the squad; keep the existing tips as part of the pool only if they're short and funny). Phone 390x844 first; nothing in the middle 30–70% except the art; VR panel too; tests/loadscreen.

- Oysterfleet front (2026-12-04): flip only the front to match the photos: lettering left of the porch; the long first-floor glazed walkway on the RIGHT of the entrance, leading to a separate hotel building on the right (the hotel part of the Oysterfleet). Inside layout, colliders, spawns and job stations stay as they are. See decisions.md.

- Ronnie's voice (2026-12-04): remake ALL of Ronnie's clips (assets/voices/ronnie, ~285 incl. the 9 held emote lines) with the owner's pick: eleven_multilingual_v2, stability 0.6, similarity_boost 1.0, style 0.0, speaker boost on, no audio tags (see decisions.md). tools/voices.py needs a per-character setting for this and a way to regenerate existing clips (same text hashes). This spends ElevenLabs credits (~285 short clips). Then tests/ronnie and tests/narrator.
- Oysterfleet outside (2026-12-04): make it look like one real building, not random shapes (massing, roofs meeting, matching eaves, walls joining, regular windows) following the photos, with the front flipped as above and the hotel building added on the right, linked by the glazed walkway. js/levels/oysterExterior.js, carpark.js. One agent for both outside items.

## Session of 2026-12-03 (container clock; earlier entries carry later dates)
- The three paused branches were gone (fresh container); their briefs were redone by new agents.
- Done: Ronnie's voice remade, 285 clips (2.31.83, 50df38e); loading screen simplified, 38 splash lines (2.31.84, 138ec91); Oysterfleet outside rebuilt from the owner's 3 uploaded photos with the hotel block and walkway on the right (2.31.85, 3dd447b).
- Oysterfleet leftovers (2.31.85 agent): lettering sits on the tall block's side wall (photo has it on a lower block; staff parking bays in the way); walkway end overhangs the tall block's corner by ~1.7 m.

- AAA review round 4 (2026-12-03, at 2.31.88): 4.9/10 (effects 3.6, post 4.3, materials 5.0, lighting 5.2, models 5.1, characters 5.3, UI 6.0 — UI fell because of overlaps under the owner's new no-overlap rule). Worst: La Grande Portion 3.6, Lewis's front 4.0, Date Night 4.3. Top 10 split into UI (1,2,3,8), WORLD (4–7 + pub chandeliers), FX/characters (9, 10). Full review was in the session scratchpad (aaa_round4.md; not kept).

- Round 4 fixes released 2026-12-03: UI overlaps + generic tests/hudoverlap (2.31.89), eating juice + boss intro + talk pose (2.31.90), La Grande Portion/beer garden/conservatory glass roof/Lewis's front/bedroom/chandeliers (2.31.91). Left: glazing-bar shadows in the conservatory sun; clumped-leaf hedge cards.
- Follow-ups batch 1 (2.31.92, 73e50ce): receipt vs pause, bubble vs GUINNESS TAP (tests/barsign), ronniemodel (WebP texture with no source: test bug), Imposter paperclip, Lidl outside now reacts to weather, Hoover/Harry use the new crumbs (tests/hoovercrumbs). Fine already: title food, buttons, fakeplayers, Oysterfleet/Lewis's outsides at night. Batch 2 (2.31.93, 4785132): Imposter film clear + brighter (impeject), Lidl lamp pools (kit.nightPool, tests/lidllamps), reloads end with the reload + 48MB decoded-sound cap (tests/sfxreload), S&D landscape labels; already fine: size 10 doors everywhere, TVs in Quest/Lewis's; loadscreen thresholds loosened; not reproduced: garden bomb carrier, hudlayout bubble after snd. Only Tommy's scan is left (needs the owner).

- Menus/loading round (2026-12-03): full-page loading scene + animated pictures (2.31.94); card fan (2.31.95, superseded); character select colours, Aidan's portrait, muted badges (2.31.96); still loading camera, two-leg walks, no vindaloo + plain S&D bomb (2.31.97); fan polish, solo maps hidden in rooms (2.31.98); no bomb on loading screens (2.31.99); final picker: pub-sign map step + 4:3 game cards with options panel and the 10 redrawn mode pictures (2.31.100, 4709146).
- Open (2026-12-03): tests/hudoverlap at 1280x720 Run the Pub open2: Tommy's speech bubble overlaps the eat meter (19px). Full test suite not run since 2.31.93.

- Later on 2026-12-03: squad colours + map peek + click variety + FPS key (2.31.101); place pictures to real scale with the squad (2.31.102); fight-poster PLAY screen, js/playposter.js (2.31.103); game-mode mini-films, 35 shots (2.31.104); Tommy back on assets/tommy.glb from fb3da7a with eyes merged into his mesh (tools/tommy_eyes.py), no blinking, scan deleted (2.31.105). Running at the time of writing: navy/gold HUD + no emojis (js/icons.js); crossfading ElevenLabs ambience zones.
- Open (2026-12-03): tests/quality (garden?q=high load timeout) and tests/getup (Chloe/Ben jump after knockdown in restaurant/date) fail on live too. Tommy not yet seen seated close up.

## Small follow-ups (2026-12-04)
- (2026-12-03) tests/ronniemodel crashes "reading 'bufferView'" in the glb reader (seen at 2.31.83; not yet checked on older code).
- (2026-12-03) tests/loadscreen flaky under load at 2.31.84 (GO timeout also on older code; "slower with picture" timing; one "pint never moved" 0.08<0.1). Rerun on a quiet machine. docs/WHERE.md's loading-screen entry still mentions "the steps".
- (2026-12-03) tests/snd at 2.31.85: S&D distance labels overlap on a phone on its side; a fake bomb carrier never planted (garden map). Not compared with older code.
- Imposter end card: the paperclip overlaps "THE IMPOSTER WAS:". The thrown-out film is dark and a parked car can hide the body.
- tests/hudlayout: S&D ammo text over the site markers (also on older code). tests/buttons: the Prop Hunt check fails (also on older code). tests/fakeplayers: the last step (an update reload) lands on the title — check against older code.
- Size 10 door walk-through only tested in the pub (not the restaurant, Lidl, Lewis's).
- TVs not checked in the Quest or on Lewis's two tellies.
- Tommy's scan: shoulders a bit square, gaps between fingers; not seen seated, in Date Night, as the boss or in his other emotes.
- The new outsides (Lidl, Lewis's front, Oysterfleet sign) don't change with night/rain; Lidl's windows lost their weather.
- Recorded reloads: some clips shorter than the reload, so the end is silent. Decoded sounds are never unloaded.
- S&D solo test: rerun once on a quiet machine.
See also [open.md](open.md) for questions waiting on the owner.
- 2026-12-06 queue (owner approved): ~6 agents at once in 3 lanes. Paused with WIP in their worktrees: AAA pub, Lidl (+ real logo, bag-open flow), Lewis's (+ kitchen walls, glass alcove), restaurant/others, MP QA lead. Resume maps 1-2 at a time after the quick/medium lanes clear; MP QA after maps land. Garden lighting agent parked (needs a quiet machine).
- 2026-12-06 rerun on a quiet machine (crashed under load, unverified): mp, mpfirst, lobby (?join= link now goes straight to the character screen), friends, buttons, leaderboard, fakeplayers, lobby12 (2.31.250 name flow); titlescreen (2.31.241/249); narrator, ronnie, tommylines, voices (2.31.239/244); juice, bites (2.31.240); snd solo; pub, places, gpumem (2.31.248); aidanw, attackcards; emoteself. Regenerate portraits (stale after the rig rebuilds).
- 2026-12-07 follow-ups: Lidl nav grid has disconnected patches (S&D bots waste time on them; on live before 2.31.273), needs the nav/snd owner. vrroom fails (VR=1) on live. cornerbtns + menus unverified since 2.31.268 (memory). Lidl CHECK=vr audit killed for memory twice. Owner's garden shot: strips and a floating pint still unexplained (2.31.270).
- 2026-12-07 later: sounds.test fails on a bagopen.js sound-name clash ('rustle', 'ding') from the Lidl pass (2.31.273). loading.test fails at 1280x720/844x390 (hedge leaves under the pint; pre-existing). lobby/fakeplayers fail the same before and after 2.31.291. Night check still to do: Prop Hunt hiding and S&D visibility at night (2.31.290). Dylan attack not checked in 2-player MP (2.31.287).
- 2026-12-06 failing tests to fix (not just load): eatsounds (duplicate em_year_cheer_1 from Aidan W's OUR YEAR emote, 2.31.242), sounds (drink/ahh in ronnieHero.js, gulp 2.31.241), soundstart (fails on base), pint finger-skin 'tris 0' and rig.test 3 checks (grips agent told). Ronnie retch_2 = 9h trimmed atrim 0.1-1.42 s, 0.12 s fade out.
