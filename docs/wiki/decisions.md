# The owner's decisions (dated)

- 2026-12-02: home screen keeps a blue background, a deeper navy (#22358a to #060a22), brass PLAY, cream text; the pub-photo background was rejected. Menus outside play follow the same scheme (2.31.74).
- 2026-12-02: real recordings are fine for sound effects; every sound specific to its thing (each food, drink, gun, reload) with 2–4 variants, never the same twice running. Made with ElevenLabs sound effects (tools/sfx.py, 2.31.71–2.31.72).
- 2026-12-02: wrong developer code never locks anyone out (2.31.65).
- 2026-12-02: Aidan O'Keeffe is "Aidan O" in the game (2.31.66).
- 2026-12-02: the S&D gun shop stays full screen on phones (said earlier; a reviewer's bottom-sheet suggestion was declined).
- 2026-12-03: places are drawn and modelled from the owner's photos (Oysterfleet, Lidl, Lewis's house; never a house number or street name; photos never committed) (2.31.74–2.31.75).
- 2026-12-03: work as chief of staff: fresh agents do the work (max 3 at once, cheaper models for routine work), this session keeps the conversation and this wiki.
- 2026-12-04: flip only the FRONT of the Oysterfleet to match the photos, not the whole pub plan: from the car park, the gold OYSTERFLEET HOTEL PUB & RESTAURANT lettering is LEFT of the porch, and the long first-floor glazed walkway is to the RIGHT of the entrance, linking to another building on the right: the hotel part of the Oysterfleet (as of 2.31.82 the walkway is on the left; js/levels/oysterExterior.js, carpark.js). Photos: front-wide/front-porch (owner's, never committed).
- 2026-12-04: Ronnie's voice: the owner picked test clip 3 as most like him: ElevenLabs voice "Ronnie" (6hLYX7R7lTtuJ7L9vGxw), model eleven_multilingual_v2, voice_settings stability 0.6, similarity_boost 1.0, style 0.0, use_speaker_boost true, no audio tags (eleven_v3 with tags made him sound Scottish/Irish). All Ronnie clips are to be remade with these settings (including the 9 held emote lines); Tommy and the narrator stay on eleven_v3.
- 2026-12-04: the Oysterfleet's outside must read as one real building, not random shapes put together: proper massing, roof lines that meet, consistent eaves/fascias, walls that join, windows in a regular rhythm, as in the photos; plus the hotel building on the right, joined by the long first-floor glazed walkway.
- 2026-12-03: the owner uploaded 3 Oysterfleet photos this session (front wide, porch close-up, from the road with the hotel block and the tall maroon sign); used for 2.31.85, not committed.
- 2026-12-03: attack cards/notifications MAY go in the middle of the phone screen; what the owner doesn't want is things overlapping each other (said after 2.31.88 moved the attack card to the top band, where it covered the eat-meter panel). The middle-clear rule stays for everything else. CLAUDE.md updated.
- 2026-12-03: owner asked for 4 HTML mockups of better map/mode pickers (it isn't obvious there are more options), richer and more animated map/mode pictures with the random flying sparkles removed, and a loading screen that is a full-page scene like their MasonCahalaneCookChristmas game, not a picture in a box. Mockups: docs/mockups/pickers.html.
- 2026-12-03: picker concept chosen: A, the peek carousel (narrower cards with neighbours peeking in, '2 / 5' counters, ‹ › arrows, dots), from docs/mockups/pickers.html; not the fruit-machine SPIN.
- 2026-12-03 (later): owner changed the picker pick to B, the card fan (3D coverflow, strip of all options, map then game). The text under the cards is only: '<mode> at <place>', the mode's description, and how many players it's for. Supersedes the A pick above.
- 2026-12-03: character-select cards get their own colours again, but muted (not bright); the first boot/loading colour must match the menus' navy; every character's face must show (Aidan O's didn't).
- 2026-12-03: no bright yellow / bright green HOST and YOU badges (owner: 'the horrible yellow and green'; they had come back): badges stay in the menu scheme. Faces must show in the lobby too.
- 2026-12-03: the fan's map pictures are too small; owner wants 5 map-scroll options and 5 game-mode picker options (most modes visible at once) as HTML: docs/mockups/pickers2.html. Solo-only maps are not shown in a multiplayer room's map picker.
- 2026-12-03: NO VINDALOO anywhere in the game, menus, loading screens or voice lines (owner: "as I've said before" — it wasn't in this wiki until now). Search & Destroy's bomb becomes a plain bomb ("THE BOMB", normal bomb look).
- 2026-12-03: the loading scene's camera stays still (no panning); things in the picture move instead. Walking characters must not look like they have 4 legs.
- 2026-12-03: from pickers2.html the owner chose M1 (big map picture + filmstrip) and G1 (two-across mode tiles). M1: games clearer, text centred. G1: mode pictures redrawn much more detailed, fitting the box with nothing cut off. 4 variations of each requested: docs/mockups/pickers3.html.
- 2026-12-03: final picker: maps = M1 V3 pub sign with V4's two-column games list (player counts) at the bottom; games = G1 V2 4:3 cards with fewer emojis, pictures still until tapped (only the selected one animates), the selected game's options (difficulty etc.) come up at the bottom. Replaces the card fan.
- 2026-12-03: no bomb on any map's loading screen (the Oysterfleet's S&D loading scene had one at 2.31.97); the in-game S&D bomb stays.
- 2026-12-03: MEET THE SQUAD looked bland with the 2.31.96 deep tints: make each card's colour clearly its own (still not neon/bright).
- 2026-12-03: Tommy goes back to his previous model (before the latest scan), with much better eyes that are part of the model (no separate eye parts), and no blinking.
- 2026-12-03: map step: the next/previous map peeks in behind, slightly see-through, before swiping. Menu click sounds vary (random variant + pitch).
- 2026-12-03: place pictures (picker + loading scene) in realistic proportions (Oysterfleet's moving cars were too big). Lewis's: Lewis and Ian outside, Ian's banged-up car with fishing gear, Lewis's BMW, a poodle and a small black dog. Lidl: Aidan O and Ollie outside in uniform. La Grande Portion: Ronnie and Chloe walking in.
- 2026-12-03: loading scenes and picker pictures: everything alive moves (no frozen people), everything in proportion (the plane must read bigger than a person). Game-mode pictures still animate only when selected.
- 2026-12-03: FPS readout on the pre-game PLAY panel hidden unless tapped. Owner wants the pre-game PLAY screens (one per mode; Quest photo) improved: 5 design options in HTML, each shown for every mode (queued).
- 2026-12-03: PLAY screens: no emojis at all, hand-drawn icons only.
- 2026-12-03: background ambience per environment made with ElevenLabs sound effects, more realistic but much quieter; owner hears the options first before anything goes in the game.
- 2026-12-03: PLAY screen = P3 "fight poster" (docs/mockups/playscreens.html) for every mode and platform, with a still picture (no animation there).
- 2026-12-03: game-mode pictures become short looping mini-films: several camera angles and spots of the real map, more animation, explaining the place; still in proportion.
- 2026-12-03: the ambience listening page (base64 audio in one HTML) didn't play in the owner's app; sending the mp3s directly works.
- 2026-12-03: in-game HUD and buttons (EAT green, THROW yellow, eat meter, pills, banners…) leave the yellow/green style: the game's navy + gold theme, optionally with a muted per-mode accent.
- 2026-12-03: ambience: use variations of the 22 ElevenLabs options (A and B) per area, very quiet; crossfade smoothly between rooms/areas by position (no jumps), and near an entrance you faintly hear the next area. Raw clips: session scratchpad ambience/raw (prompts.json there) — regenerate from prompts if lost.
- 2026-12-03: NO EMOJIS anywhere in the game: every icon hand-drawn (one consistent style), on all screens, HUD, VR panels and text.
- 2026-12-03: game-mode pictures: drop the multi-angle mini-films (2.31.104); back to the original single angle per mode, but more detailed (keep real proportions and motion).
- 2026-12-03: attack direction arrow on the HUD that follows the camera; top-left eat-meter panel crisp and detailed; menu food rain must not stick at the top; speech bubbles exactly above heads; no huge ceiling showing outside a building.
- 2026-12-03: owner sent photos of Ronnie and Chloe (never committed) for detailed 2D and 3D likenesses for the menus: 5 variations of each, shown before anything goes in the game. Owner OK'd sending the photos to Google Gemini (connected service) for this.
- 2026-12-03: owner happy with the ambience at 2.31.106 (js/ambience.js LEVEL 0.022, zone crossfades).
- 2026-12-03: Gemini image models are blocked on the connected key (free tier, limit 0). Owner chose to have Ronnie and Chloe drawn locally instead (SVG/canvas 2D + three.js busts), 5 of each, shown before use.
- 2026-12-03: owner picked the 'bold comic ink' 2D style for Ronnie and Chloe; wants full-body turnarounds (front/3-4/side/back, left and right) and walk cycles for menu animations, tested walking into La Grande Portion (preview first, not in game yet). Sources in the session scratchpad likeness/ (not kept across sessions).
- 2026-12-03: comic-ink Ronnie/Chloe feedback: bigger cartoon heads (easy to identify), trouser top joined to the legs (no separate hip piece), faces visible when walking sideways (only hidden when they turn their backs).
- 2026-12-03: comic-ink round 3: heads always face the viewer even when the body turns; clean faces (no stray lines), features fixed to the head; no pure side views, people turn 3/4 at most (back view only when going away); Ronnie's hair is near-skinhead (no quiff).
- 2026-12-03: (2.31.109) in-game HUD restyled navy/brass/cream with a muted accent per mode; no emojis anywhere (js/icons.js, drawn icons); attacker direction arrow under the attack card. js/howto.js still pending in tests/noemoji.
- 2026-12-03: comic-ink Chloe signed off ('perfect'). Ronnie fixes: natural back-of-head (applies to every character in this style), hair the same colour as his beard, slightly longer crop with the hairline/sideburns visible down the sides, better ears.
- 2026-12-03: comic-ink Ronnie (big build, belly poking out under tee) and Chloe signed off for menu use. Owner is sending a photo of each squad member to make them in the same style; Tommy first (photo not committed). Where in the menus: still to be decided.
- 2026-12-03: eat meter picked: eatmeter2 option 1 (portrait ring = size, thin bar = combo) with option 3's lettering (stage title under, burger + text above). The ring portrait will become each character's 2D comic-ink face once all are drawn.
- 2026-12-03: squad comic-ink notes: realistic short beards (none bushy; Aidan W and Connor fullest), accurate less-round face shapes; Aidan O long pushed-back hair, full short beard; Lewis chiselled, light goatee+moustache, darker brown curtains curly at back; Ben chiselled; Alfie messy not curly; Dylan slightly longer messy; Harry less tall curly; Tommy faint beard, darker brown curtains; Ethan red-tinted nose.
- 2026-12-03: home screen: single quick chomp; food restyled to match; tap Ronnie = voiced bubble (finishes before next tap), escalating annoyance from tapping and from not being fed; food is fed by the player (no auto-eat), idle hint glows a food + 'Feed Ronnie'; smaller device row. Pub-sign logo options requested. Friends system: explained, design pending owner's choice.
- 2026-12-03: owner: show changes first, push only when the owner says (agents commit locally, then wait).
- 2026-12-03: friends v2: unique usernames (asked on first launch, changeable with cooldown) instead of friend codes; profile picture (squad ink face or own photo, small, server-stored); notifications tab top left (bell + badge) instead of middle-screen pop-ups. Not released; server deploy needs owner's yes.
- 2026-12-03 (later): owner reversed 'show first': release as soon as tests pass again (it didn't save time). Server deploys still need the owner's yes.
- 2026-12-03: (2.31.118) map/mode pictures and loading walkers use the comic-ink squad (js/inkfolk.js): LGP Ronnie+Chloe, Lewis's Lewis+Ian, random cast elsewhere (seeded per picture and session); pictures whose text names someone keep them (GIANT LEWIS, GO ON, RON!). Owner also asked for realistic cars (black BMW, battered Ian estate) and more realistic buildings in the same ink style.
- 2026-12-03: (owner) no planes in the loading scenes or pickers; each place is framed so its building and grounds fill the picture (`PLACE_ZOOM` in js/howto.js), with less sky and more architectural detail. People stay in proportion and the camera stays still.
- 2026-12-03: (owner) places: the WHOLE building stays in the picture; the squad is as big as in GAME · EVERYONE by standing near the camera (perspective, `PERSP`/`upm` in js/howto.js); anyone at a door or a car stays that size. Arms are one continuous shape (js/inkfolk.js `arm`, tests/inkarms.test.mjs).

- 2026-12-03: Owner approved the friends server deploy, profile photos as they are (no moderation yet). Deployed server/worker.js at 2279820 to ronnie-mp12 via API with keep_bindings secret_text; the CRASH_KEY, ELEVENLABS_KEY and ROOMS bindings are still there. /fr answers (403 "who are you" for an unknown key).

- 2026-12-03: Owner picked "MONSTER everywhere" (text, can labels, voice lines), replacing the MONSTOR parody spelling, after being warned it matches the real Monster Energy brand. Queued behind the 3 running agents.

- 2026-12-03: VR is PAUSED, not removed. Hide VR behind a flag and keep the code. Don't optimise for VR or run VR tests for now. Done in 2.31.135: `js/config.js` `VR_ENABLED = false` (+ `vrOn()`); the dev toggle is `sessionStorage rs_vr = '1'` (dev panel, MULTIPLAYER tab); the vr/vrroom tests skip unless `VR=1`; `tests/vroff.test.mjs` proves nothing asks navigator.xr with it off.
- 2026-12-03: Don't resize Noah's 3D model (it stays 1.73).
- 2026-12-03: Attacks should carry less text. No text strip at the bottom: one short line at the top, under the corner buttons, saying what's happening, with the animation visible underneath.

- 2026-12-04: All start tickets should look alike, with no pictures, like RUN THE PUB in 2.31.129. Queued for when the paused jobs resume. "The UI in the top left" means each mode's in-game top-left HUD (e.g. the whole-squad eat meter), not the tickets; mockup is docs/mockups/topleft.html.

- 2026-12-04: Top-left HUD: the owner picked option 1 "ring and stack" for THE WHOLE SQUAD (being built). Every other mode gets its own mode-specific design, not one shared template, and need not sit top left. Boss Fight keeps a full-width health bar across the top. The owner reads options more easily as PNG sheets than as HTML in the app.

- 2026-12-04: Interactivity picks from docs/mockups/interactivity.html (owner's own words kept). HOLD: don't build any of these until the owner has commented on the other mockups.
  - Body as he grows: The floor knows; Belly drum.
  - Picking up and throwing: Wind-up throw; Chalk arc ("make it very feint").
  - World reacting: Gawpers; Ronnie chant ("make this chant sound with ElevenLabs, sounds like lots of people doing it"); Collateral.
  - Lobby while waiting: Ready slam; Poke a mate; Chat from the card ("improve the overall lobby UI; stop the lobby getting overcrowded with people speaking; test several people talking at once with longish messages and SHOW the owner first").
  - Emotes: Join in ("show me the examples; don't like the 'I love you lads' one"); Two-person emotes ("show me the options").
  - End of game: Till roll; Match of the Day ("skippable, but not for the first few seconds; show a countdown with animation for when you can skip").
  - Mode moments: Boss: in the gob; Imposter: pint votes; Eat-Off: last ten.

- 2026-12-04: Owner wants a full detail pass.
  - Every food: checked and remodelled.
  - Every item in every multiplayer map: remodelled individually in much more detail.
  - Then a per-room audit of every map: many angles; nothing jittering or overlapping; nothing through walls or floors; no gaps.
  - Plan:
    - tests/mapaudit.test.mjs (audit and fix).
    - One remodel agent per map, in turn: pub, then Lidl (shop), Lewis's (garden), La Grande Portion (restaurant), bedroom.
    - A checklist per map in docs/remodel/<place>.md, so the work survives restarts.
    - The food agent does the all-foods remodel after the bite-stutter fix.
  - At most 3 agents at once.

- 2026-12-04: Owner rule: no difference in detail within a map (or between foods). Every object is raised to the level of the most detailed one. Each remodel keeps 1-5 ratings in its checklist and makes a side-by-side consistency sheet.
- 2026-12-04: The map audit (`tests/mapaudit.test.mjs`, 2.31.153) is in. Problems that aren't fixed yet are listed in `tests/mapaudit_known.json`: pub 797, garden 227, shop 65; restaurant and bedroom have none. Each map's remodel agent must get its place to 0, either by fixing the problem or by allowlisting it with a reason in `tests/mapaudit_allow.mjs`. It must not use MAPAUDIT_BASELINE to hide real problems.
- 2026-12-04: The owner allows 3D models from the internet ("Yes you can use models on internet").
  - Licences: CC0, public domain or CC-BY only, because the repo is public.
  - Credit each model in `assets/models/CREDITS.md` with its source and licence.
  - No real brand logos or text: strip them or replace them.
  - The models must match the game's look and stay within the perf/gpumem budgets.
  - Hosts already allowed: polyhaven, kenney.nl, poly.pizza.
