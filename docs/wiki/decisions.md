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
- 2026-12-03: place pictures (picker + loading scene) in realistic proportions (Oysterfleet's moving cars were too big). Lewis's: Lewis and Ian outside, Ian's banged-up car with fishing gear, Lewis's BMW, a poodle and a small black dog. Lidl: Aidan O and Ollie outside in uniform. La Grande Portion: Ronnie and Chloe walking in. (CORRECTED 2026-12-22: the breeds were wrong; both dogs are based on the owner's photos, see that entry.)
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
  - (Dropped 2026-12-06 by the owner: real brands and logos are now allowed.) ~~No real brand logos or text~~
  - The models must match the game's look and stay within the perf/gpumem budgets.
  - Hosts already allowed: polyhaven, kenney.nl, poly.pizza.
- 2026-12-04: The owner's top-left HUD picks (docs/mockups/topleft.html, round 2). Their words are in quotes.
  - Whole Squad: option 1, "lose the text under the line where it says combo 72/90".
  - Supermarket Sweep: option 4, "make it slightly better".
  - Ian's Barbecue: option 5, "a bit better design".
  - Date Night: option 2. Make it clearer when to eat: "the whole top box turning green saying eat now rather than just a small tag underneath".
  - Eat-Off, 1 player and 2 players: option 1, "improve the timer ui to make it bigger and clearer", with more animation in the moving bar at the top.
  - Ranked Eat-Off: option 5.
  - Run the Pub, all three nights: option 2, "make time more clear".
  - Imposter, 1 and 2 imposters: option 1.
  - Boss Fight: option 2.
  - Prop Hunt: option 5.
  - Search & Destroy: option 1, "only the top bit with the score, just improve it to make it a bit better".
  - Free roam, with the squad and just you: option 1.
  - Build these in one HUD agent together with the button picks once they're in. If the button picks are late, build the HUD on its own at the next free agent slot.
- 2026-12-04: Top-left HUD picks built, 2.31.171 (js/tlhud.js; docs/WHERE.md has the map). Calls made where the mockup left room:
  - Run the Pub's tab lists the last three drinks poured (and who for), not the waiting orders: the ORDERS panel already shows those.
  - Date Night's suspicion bar fills with strikes while she's watching, and drains as the eat window runs out while she's away.
  - The 1-player eat-off's score to beat is your own best (rs_best_chonkoff); 2 players is player 1's score.
  - Screenshots in headless Chromium at 1280x720 can miss the DOM eat meter: frames take over 300ms there, so wristDomSync hides it. Not a game bug.
- 2026-12-04: Lewis's remodel paused after batch 1, 2.31.163 (the house inside and the patio).
  - Batch 2 is written but not applied: docs/remodel/garden_wip/garden2.js, wired in by edit10.py.
  - The known audit list for the garden is at 179.
  - Queue: Lewis's resumes after the HUD agent, ahead of La Grande Portion.
  - Batch 1 ran MAPAUDIT_BASELINE because eased edges re-keyed old entries. Next time, check the diff against the old list instead.
- 2026-12-04: Owner: grass and ground must not be perfectly flat. "It's not mountains or anything overly but when the grass is 100% flat it doesn't look real", "or even just make it look not flat completely".
  - Plan: one shared ground pass (js/levels/ground.js) for every grassy or outdoor ground: garden, lewisFront, garage, pub's beer garden, carpark and outdoor.
    - Gentle bumps of a few cm, smoothed to flat near walls, paths, paving and props.
    - Bump and normal detail, colour patches, worn patches and tufts.
  - Physics: walking must still look right. Either a heightfield matching the bumps, or bumps small enough that feet don't visibly float or sink. Check this with fake players walking.
  - Done by the Lewis's agent when it resumes, as its first job. Map agents leave grass and ground surfaces alone until then.
- 2026-12-04: Lidl remodel done, 2.31.158–165. Its map-audit list is at 0.
  - Left at 3–4 because the builders are shared with other maps: shelf products (stock.js), floors (kit.js `floor`) and downlights (kit.js `lamp`).
  - These go to one shared-builders pass after the map remodels, so every map gets them at once.
- 2026-12-04: Owner, with a screenshot of the pub's loading screen: "Fix all the loading screens, this one for example the only thing moving is a car at the front, the rest is just an image. There is also a random burger flying across the screen so remove this. All loading pages should have moving parts across the whole thing not just one car."
  - Every place's loading scene should come alive across the whole picture: clouds, smoke, lights, signs, birds, people, traffic, foliage and so on. It must not be one moving car on a still picture.
  - Remove the flying burger.
  - The camera stays still (2.31.128) and nobody appears twice.
- 2026-12-04: Owner: improve the character models and movement ("weird jittery and bits stretch have sharp edges or are see through or not natural"). They approved the skeleton plan plus the 10 extras, and gave permission to "find and download needed files". They believe the scans are in GitHub.
  - Findings so far:
    - assets/squad/*.glb are single meshes with no skeleton (glTF-Transform, about 18–70k verts).
    - ragdoll.js auto-skins them at load to 11 rigid bones, using the hand-set `bind` points in squad.js. That causes the stretching, the sharp folds and the see-through joints.
    - The local clone is shallow. Unshallow it to look for the original scans in history (squad glbs added around 2026-12-02; Tommy's 2026-11-09).
  - Tools:
    - Blender runs here as `pip install bpy` (5.3, cp313).
    - Hosts added to the Default environment: quaternius.com, github.com, objects.githubusercontent.com, codeload.github.com, mocap.cs.cmu.edu, Google Drive and opengameart.org.
  - Animation sources: CC0 or free-to-use only (Quaternius, CMU mocap). Mixamo is out: it needs the owner's Adobe account and its files can't sit in a public repo.
  - Plan:
    - A real skeleton with smooth weights, twist bones, a clean-up of the scans, and a CC0 animation library retargeted onto it.
    - Blending and foot IK, a jitter fix, belly and hair springs, look-at, blinking and chewing, ragdoll on the new skeleton.
    - A model check test.
    - Ronnie first as the trial, then the rest.
  - Queued after the loading screens.
- 2026-12-04: Owner, on the characters: "Use higher models where possible I want these on phone at least."
  - Use the highest-detail character models available: the original scans if they turn up in history, otherwise the current ones refined.
  - Phones get them too. A lighter version only far away, never a cut-down phone version up close.
  - Keep performance with smarter fixes, not lower detail.
- 2026-12-04: Owner, on the loading screens: people are different sizes. At Lidl someone is massive at the front and small behind. "I like the la grand portion as it's simple and both Ronnie and Chloe are the same size. Keep the same sort of style as this with the building size or what's in view and then have people the same size as them also."
  - La Grande Portion's loading scene is the model to follow: a simple scene, the building at that scale, and everyone the same size as Ronnie and Chloe there.
  - Apply this to every place, together with the earlier brief: movement across the whole scene and no flying burger.
- 2026-12-04: Owner: "people far away should be in detail if you scope in on your weapon at them."
  - Choose a character's level of detail by its size on screen (allowing for the camera's zoom), not by distance. Scoping in, e.g. in Search & Destroy, then shows the full model.
  - The full model must be swapped in on the frame the scope opens, with no pop-in. Part of the character remodel; the model check test covers it.
- 2026-12-04: Pub remodel paused at 2.31.167.
  - Done: walls, ceilings, windows, pillars, beams and pictures at 5. The grass in the corridor is fixed, and the new map-audit check `grass` fails on any grass tuft under a ceiling.
  - Map-audit known list for the pub: 422, down from 699.
  - 29 items still below 5: back bar, bottles, MONSTER fridge, snacks, ale board, canopy, arch lamps, floors, doors, kitchen, kegs, restaurant chairs, décor, signs, and everything outside and in the car park.
  - Queue: loading screens (running), then characters, then the pub part 3, La Grande Portion, the bedroom and the shared builders.
  - hudoverlap at 844×390 (#rp-events against the attack card) is with the HUD agent.
- 2026-12-04: Loading screens redone (2.31.170). Finding: the level build holds the page up in one go (~50 s in a software test, seconds on a phone), so anything the page draws froze; only CSS/compositor motion kept going, hence "only the car moves".
  - Rule from now on: everything that moves on the loading screen is a canvas drawn once and moved by Web Animations (transform/opacity only). loadart.js `SCENES` holds each place's moving parts; the canvas picture keeps only the lit windows, weather and mode touch.
  - Everyone is one size: La Grande Portion's Ronnie and Chloe (about half the picture's height, `PEOPLE`), real heights at half the spread. On a phone held upright, cars go along the road in front at the people's size; on a wide screen a car goes along the picture's own road at the building's size.
  - Nothing moves over the pint or the funny line; props in front stand clear of them.
  - Flying burger (THE WHOLE SQUAD's touch) removed. A cast bug fixed in inkfolk.js: a negative seed left holes in the cast, so someone was missing.
- 2026-12-04: Owner: "Turn the emote options into a html to view with a stop motion for each showing what could happen. Only a few frames each."
  - Rework docs/mockups/social.html's Join in and two-person emotes so each has a few-frame stop-motion (3–5 frames) of what happens.
  - Keep the BUILD IT / MAYBE / NO picks, the comments and COPY.
  - Queued for the next free agent slot.
- 2026-12-04: Owner, on Search & Destroy (one agent, next free slot, ahead of the emote stop-motion):
  - "The gun sounds don't sound real, I need a sound to happen for each individual shot or it just blends into one." Every shot gets its own clear, punchy sound, and fast fire must not blur into one. CC0 recordings are allowed (credit them in assets/sfx/CREDITS.md).
  - "more clear when you hit someone, maybe with small hit markers and also the enemy players body reacting or moving slightly to the hit." Small hit markers at the crosshair; the enemy's body flinches where it was hit.
  - "Search and destroy currently lags quite a bit too so fix this." Find the cause on a phone and fix it without lowering quality.
  - "make the Lidl spawn in the opposite corner to the entrance rather than the break room."
- 2026-12-04: Uneven ground done in 2.31.168 (js/levels/ground.js; feet follow `room.floorAt`). Lewis's remodel paused at 2.31.176.
  - Garden audit known list: 99. 84 checklist rows still below 5: cabin, front of the house and street, house shell, fridge, roof, fences, incinerator and the items at 4.
  - Queue, in order: S&D (running), emote stop-motion, Lewis's part 3, La Grande Portion, bedroom, shared builders.
- 2026-12-04: Real skeletons for the squad, Ronnie first (`docs/characters/plan.md`). Motion only from CC0 (Quaternius UAL) or free-for-commercial-use (CMU mocap) sources, credited in `assets/models/CREDITS.md`; never Mixamo. No higher-detail scans exist in the history: the scans are already shown at full detail on phones (HIGH tier). The rigged body keeps the same ragdoll (11 physics parts), so poses, emotes, seats and falls carry over; roll out one character at a time (`tools/rig/chars.json`, `rig` in squad.js, `tests/rig.test.mjs`).
- 2026-12-04: The owner's social picks (docs/mockups/social.html). Their words are in quotes.
  - Lobby chat: option 2, CAPPED FEED (3 lines). "on the player cards the name gets cut off, show me variations where this doesn't happen like 6 variations and doesn't need to be centered names and pictures". Next step: a mockup of 6 player-card variations where names are never cut off; names and pictures don't need to be centred.
  - Join in: build MY HONEST REACTION (everyone) and SIUUU IN SYNC.
  - Two-person: build HIGH FIVE and CHEST BUMP. How they start (owner): "Rather than choosing who to do it with you should start the emote and then someone can come near you within a radius and it will give you them the option to do it with them". You start the emote on your own and hold the pose; anyone who comes within a radius gets a prompt to join in.
  - The interactivity build, these included, starts once the owner has picked the button layouts (buttons.html), as they asked.
- 2026-12-04: S&D: every shot its own sound (real CC0 gunshots, your own vs distant), hit markers + body flinch on hits; Lidl's defenders spawn in the far corner opposite the entrance (THE FREEZERS), not the stock room / break room (2.31.179).
- 2026-12-04: Lewis's part 3 released as 2.31.180 (new js/levels/gardenfit3.js). The garden known list is at 72, with 0 failing. 50 checklist rows are still below 5: the cabin, the front and street (lewisFront.js), the garage, the loo, fences, beds, patio, the neighbours' houses, the inside walls and floors. The garden's sun shadow casters are at 142 of 145, so new parts must go into the merged level mesh.
  - Queue: test-health agent (now), then Lewis's part 4, bedroom, shared builders.
- 2026-12-04: Lobby player cards: the owner picked variation 3, AUTO-SHRINKING NAME (docs/mockups/playercards.html). It keeps the centred tiles; a long name wraps to 2 lines and shrinks, never below 9px, and is never cut off. This goes in the lobby build with chat option 2 (capped feed). The lobby build still waits on the button picks (buttons.html).
- 2026-12-04: The bedroom is off the map picker (owner: "not delete but just not playable"), 2.31.186. menu.js `OFF = ['bedroom']`; the code stays and a `?go=1&place=bedroom` link or dev mode's map picker still opens it, for tests. No bedroom remodel. The detail pass ends with La Grande Portion, then the shared builders.
- 2026-12-04: Owner request, characters:
  - Research the 12 principles of animation in immense detail and follow every one of them, both in how characters move and in the models themselves.
  - Rigs get 30x the bones and moving parts of the old body. The old ragdoll skin had about 11–16 bones, so the target is about 480 or more per character, with face, fingers, twist and corrective bones and soft parts (belly, chins, cheeks). The Ronnie trial has 32.
  - More detailed body parts, so nothing stretches or passes through another part.
  - If needed, split each person into body parts, show the parts separated (an exploded sheet per person), and rebuild them with joins nobody could spot.
  - This counts as approval to go past the Ronnie trial.
  - Plan:
    1. docs/characters/animation_principles.md (the research, plus an audit of today's animation against each principle);
    2. exploded sheets per person;
    3. Ronnie rebuilt and rigged first, measured with the trial's stretch and see-through numbers;
    4. then the rest of the squad.
  - Far characters keep the existing size-on-screen detail levels, with full detail when scoped in.
- 2026-12-06 (agent, for the owner to overrule): tests/gpumem's S&D pub budget raised from 375MB to 385MB (2.31.225). Loading got quicker, so its 9s window now sees every S&D bot drawn (~375MB); before, it caught the last of them still on their way (363-371MB). At 25s both versions had the very same textures on the chip, so nothing more is used: the old 375 only passed because some bots weren't drawn yet. Staggering the bots' first draw would only push them past the 9s again, not lower the real peak, so it wasn't done.
- 2026-12-06: AAA map overhaul (owner's brief AAA_Map_Overhaul.md, max effort): one agent each for the pub, Lidl, Lewis's property, and La Grande Portion + other maps. Each writes docs/maps/<place>_overhaul.md. The owner allowed more than 3 agents at once that day, to use tokens before a limit reset.
- 2026-12-06: Multiplayer QA programme (owner's brief Multiplayer_Testing_and_Optimisation.md, max effort). The lead agent does the audit, harness, network emulation and fixes now, and the full map × mode × player-count matrix after the map overhauls land. Rooms stay at 12 players. Load tests run on a local server only: never against the live Worker, and never deploy without asking the owner. The report is docs/multiplayer_qa.md, with every result labelled GENUINE, SIMULATED or UNVERIFIED.
- 2026-12-06: Hand grips (per-item finger grips, nothing inside the object or floating) at max effort: docs/characters/grips.md, tests/grips.test.mjs.
- 2026-12-06: A comment in pub.js swallowed the line setting up the pub chairs (2.31.230; hotfixed in 2.31.235). Every agent must run lint before each push.
- 2026-12-06: The owner dropped the no-real-brands rule: real brands and logos are allowed (cans say MONSTER ENERGY). The owner also wants the word "chonk" removed from the whole game.
- 2026-12-06: HUD rule (owner): no UI covers buttons and no button covers UI; on collision the layout adjusts to fit, never into the clear middle. Seen: Ian's BBQ panel under the mic/chat/pause buttons in multiplayer.
- 2026-12-06: Tommy's voice: the owner picked sample 1 "steady": ElevenLabs clone "Tommy" (aAMpOb3QMsx7SxE7WkuG), eleven_multilingual_v2, stability 0.6, similarity_boost 1.0, style 0, speaker boost, no audio tags, ALL-CAPS lines sent in sentence case (the same as Ronnie). All Tommy clips remade with it.
- 2026-12-06: speech bubbles (owner): fixed just above the head, never move up or down; they go BEHIND HUD buttons/panels (the one exception to 'nothing overlaps' on the HUD); bubbles may overlap each other, nearest speaker on top.
- 2026-12-06: Lewis's cabin and kitchen (owner, via the coordinator; released 2.31.272): less litter on the cabin floor and a full black bin bag in it (two, gardenfit8 `rubbishBag`: the lounge's in the front corner by the partition, clear of the squad's way in from the doors); windows either side of the cabin doors, matching the others. Kitchen: textured walls with a normal map (every house wall: gardenfit9 `plasterWalls`), skirting, splashback, sockets, a readable calendar instead of the red-framed poster, framed prints, and a recessed glass alcove right of the fridge (a 16cm build-out on the dining wall; branded pint glasses, halves, tankards, chalices, tumblers). Glass is drawn without transmission (too costly on phones and the Quest): a Fresnel edge, reflections added pre-multiplied, one instanced draw a shape.
- 2026-12-07 (owner): Quest/VR development paused; phones only (iPhone first). Skip VR tests and work until the owner restarts it.
- 2026-12-07 (owner): S&D buy time 12 s (was 22; released 2.31.283).
- 2026-12-07 (owner): multiplayer: any number of players may pick the same character; each player has their own username and a unique colour; team modes keep team colours, with a small dot of the player's colour by their username. Rooms go up to 20 players (friends only, all in the UK, so room DOs get locationHint 'weur'); the server change waits on the mpqa hardening deploy, which needs the owner's go.
- 2026-12-07 (owner): MetaHumans considered. The owner wants the Connor close-up realism test (skin, eyes, hair cards) SHOWN first; don't release it without the owner's OK.
- 2026-12-07 (owner): no changing weather anywhere: sunny by day, dark and clear with the moon at night. No rain, wind or storms. The ambience (wind especially) was far too loud; outdoor sounds sit under the voices and effects.
- 2026-12-07 (owner): mode locks from the dev menu apply to the whole game for everyone (modelocks.json now; dev-menu writes via the server's /locks after the server deploy). Locked modes are greyed at the bottom of the picker.
- 2026-12-08: character models: owner wants AAA proposals SHOWN first (reference / current / proposed renders per character, options A/B/C, roster line-up, gallery page) and approves per character before ANY change to models, textures, rigs, outfits or proportions. Approval for one character is not approval for others.
- 2026-12-08: the owner kept the ORIGINAL Oliver MY HONEST REACTION (nodding, hands crossed, no boom); the 2.31.327 remake (js/emotekit/oliver.js honest) is no longer used. Restored in 2.31.332.
- 2026-12-08: Lewis TOO TALL: the owner first asked for the original (2.31.333), then changed their mind: KEEP THE NEW ONE (js/emotekit/lewis.js tall, pigeon, cam 1.5), restored in 2.31.334.
- 2026-12-08: CHARACTER MODELS: the owner REJECTED all the model proposals (options A/B/C, every character): keep the original models. Nothing from them was ever in the game; don't propose model rework again unless the owner asks.
- 2026-12-08: Imposter: MAX 2 IMPOSTERS (the owner, after trying the 4-imposter version); fix every flaw in the audit. Attack card for someone else's attack: no tagline (GONE VIRAL! etc.), no 'A → B' name chip, the target's name in red and clearer, crisper and a bit smaller.
- 2026-12-08: the owner's master efficiency instruction: one master task list in DEVELOPMENT_STATUS.md (repo root), updated by the chief-of-staff session at each milestone (agents report, they don't edit it); consolidate briefs by shared system; implement, don't narrate; never cut quality or skip approval gates.
- 2026-12-08: the owner DROPPED: the Connor skin test, Lewis's shirt slit, Ian's BBQ intro title position, and locking modes. Don't raise them again.
- 2026-12-08: PERMANENT RULE (the owner): every character uses their OWN hands, skin, arms and proportions in every animation and interaction; never a generic replacement hand; animations change the pose, never the anatomy; skin tone consistent head to toe. This authorises hand/forearm skin-tone and seam fixes (faces, outfits and likeness stay the same).
- 2026-12-08: S&D pick-ups are only the ammo box, the health kit and the bomb. Every power-up, the kebab/trauma kit and the stab vest are removed. Explosions (bomb, RPG, grenade launcher, later throwables) are bigger, clearly visible and a kill up close (walls still block).
- 2026-12-13: Armour removed from S&D for good. EMOTE must NOT hide during S&D buy time: SHOP and EMOTE both fit. No retention features (nothing to bring people back). Wanted: a leaderboard tracking stats per username. The rest of the UI brief §9 is lost: continue consistent visual style without it.
- 2026-12-13: Hands: the owner now ALLOWS repairing/retopologising/reconstructing hand geometry (fused fingers, holes, misaligned knuckles), rebuilt finger skeletons and hand-made skin weights, keeping each person's own size, proportions, finger lengths, skin and look (never a generic hand); originals backed up first. Full brief condensed in the session scratchpad brief_hands2.md; permanent rules go in CHARACTER_ANIMATION_STANDARDS.md.
- 2026-12-13: Hands rework backup point: commit 888db3e5 (2.31.391) holds every original hand/rig before the geometry rework (the git proxy can't push tags).
- 2026-12-14: Hands rework progress: stage 1 (2.31.394) hands made beforehand by `tools/hands/build.mjs` into `assets/squad/*_rig.hands` (lossless; runtime fallback kept); stage 2 (2.31.398) Oliver remade, finger lines laid out again where a scan's make no hand (`handrig.js over.regular`), web/knuckle skin wrapped onto the new fingers, finger texture by brightness. Videos: scratchpad anatomy/video/s2v.mp4. Left: fists that close as claws (Tommy, Chloe, Ian, Alfie, Connor, Aidan W), thickness profile/edge loops (stage 3), hand-made weights (6), §10 checks (7), emote demo + per-character summary (8); grips 22 wrong vs 17 before stage 2.

- **2026-12-14:** New head models for all 15 came in from a separate head-swap session (e402e489, 2.31.413 merge; 2.31.417 in game), so the "new faces" the owner asked about now exist. Hands were rebuilt for them. Side effects found: Aidan's pint 8.8 cm off his hand, Alfie's thumb-web stretch 78 → 104 mm (hands agent fixing). Thumb remake (own owner class, real web) queued under the 2026-12-13 geometry rule: it fixes Chloe L's flat thumb and the Alfie/Connor web stretch round a glass.

## 2026-12-15: animation rework, Tommy first (owner)
- The models are fine. The problem is animation: movement is jolty, and limbs clip through the torso when walking, turning and falling. It has come back after several fixes, so diagnose the root cause before changing anything.
- Target: like a GTA V NPC. Clip-based state machine (idle/walk/run/turn/stop), 0.15-0.3 s cross-fades, speed-driven blend, dt smoothing, interpolated network positions, foot planting/IK, joint limits, per-limb capsules for falls.
- Tommy ONLY until the owner approves; keep his own articulated hands. Clips must be authored or CC0/PD/CC-BY, never Mixamo. Proof: 5 captured tests (start/stop, 180 turn, wall, fall, arms close-up). Brief: scratchpad brief_anim.md.

## 2026-12-16: Tommy rebuilt as layers (owner)
- The owner asked for it, which overrides the earlier "model rework rejected" note for Tommy only. Tommy is slimmer than his merged clothed mesh, so: BODY (slim, own hands, new head) + SHIRT + OVERSHIRT, all on one skeleton.
  - Layer gaps body < shirt < overshirt; spring bones on the hem, sides, back and sleeves.
  - Light enough for 20 players on phones.
  - Same textures and logos.
- Tommy only, behind a switch defaulting off, until the owner approves the renders (front/side/back; stand, walk, run, turn). Reference photos stay in uploads and are never committed. Brief: scratchpad brief_layers.md.
- 2026-12-16 note: 180 agent worktrees on disk (12 GB free) made worktree creation fail twice ("could not read git config"). Prune finished worktrees when convenient.

## 2026-12-16 (later): full Tommy spec + permanent body rules (owner)
- Rest pose: arms hang straight down, relaxed, fixed at rig/bind level (the owner's sketch: current = arms bent up and out; proposed = slim, arms down at the sides).
- PERMANENT body rules for ALL characters (Tommy first, then the others after approval):
  - (a) rigid limb bones, bending only at joints, no mid-bone bend/stretch/scale, no candy-wrapper;
  - (b) no self-penetration: per-limb capsules, torso box/capsule, head sphere;
  - (c) joint limits (elbows and knees bend one way);
  - (d) self-collision, with the clothes on top;
  - (e) rework every animation that breaks the rules, and list them.
- Animation: a real clip state machine (idle/walk/run/turn/stop/fall), retargeted pre-made clips preferred (CC0/PD/CC-BY, never Mixamo).
- No "tommy game" repo exists (checked 2026-12-16), so the work is in Ronnie-simulator. Addendum: scratchpad brief_layers2.md.

## 2026-12-16: Tommy in layers, stage 1 approved
- Owner said "Yes" to 2.31.434 (layered Tommy, off by default via `rs_tommylayers`). Go ahead with the rest of the spec, still Tommy only: clip state machine, body rules a–e, proof shots + video, FP sleeves, far cloth LOD, tee flashing fix.

## 2026-12-16 (later): Tommy body shape from visible features
- Owner: the layered Tommy still looks stocky and wide, especially at the top (chest/shoulders). Work his body out from the visible features (head, neck, arms, legs), overlaying a body outline if useful. Fit the body to that, then put the clothes on top. Only the red overshirt needs to move separately.
- No colour may bleed between parts: the white tee shows red bits at its bottom edge.
- Not yet on for players; squad rollout not approved.

## 2026-12-17: Tommy body shape feedback (on 2.31.437)
- Owner: the green outline is the right body shape. The hidden skin body looks strange: the shoulders dip far below the green line (neck-to-shoulder). Make the body follow the outline.
- The shirts should be slightly BIGGER than in .437 (not slimmer).
- The bottom curls up and shouldn't: the body/tee/overshirt bottoms must hang straight.

## 2026-12-17: Tommy hand & finger overhaul
- Owner: full inspection and overhaul of Tommy's hands (geometry, bones, axes, weights; not pose tweaks), tested through whole motions, before/after close-ups and a video, then a documented standard for the squad. Tommy only until approved. No generic or swapped hands. Brief: scratchpad brief_hands2.md. Kept off for players behind a switch until the owner approves.
- Still unanswered: flatten Tommy's puffed sleeve tops or accept 2.31.438's shape.
- 2026-12-17 (hands round 2, owner): first round "look a lot better". Remove the flap/notch of skin sticking out at the thumb web (between thumb and first finger, back views, both hands).
- 2026-12-17 (guns, owner): on two-handed guns the left hand must be UNDER the gun holding it (palm up under the fore-end), not on top or beside. Tommy first with the new hands; a shared anchor change for the squad waits for approval.

## 2026-12-17: Griddy emote rebuilt from a reference video
- Owner: completely redo the Griddy from their reference video (movement, timing, rhythm), rebuilt not tweaked; own models/skeletons/hands; no slide, seamless loop; Tommy first with front/side/rear videos compared against the reference, then every other character checked one by one. Brief: scratchpad brief_griddy.md. The reference video is never committed; no other game's assets, audio or name in the repo.
- 2.31.440 (2026-12-17): stage 1 released for Tommy only (js/emotekit/griddy.js behind `NEW_GRIDDY`; the others keep the old emote, Ronnie and Alfie checked frame-identical). Reference loop = 182 frames = 16 beats of 0.379 s. The eyes move in the reference is flat hands beside the eyes, palms out (not finger rings). Chief-of-staff check of the comparison video: timing matches; arms too high on the out-beats, hands hover at the belly on the in-beats instead of dropping to the hips, body too squat and square-on, heel taps short. Sent back for round 2; not approved by the owner yet.

## 2026-12-17: Tommy hands round 2 released (2.31.441)
- Still behind `rs_tommyhands`, Tommy only. Web flap fixed in geometry and weights; left hand under the fore-end and cupping the pistol, first and third person, only with the new hands on.
- The under-the-gun anchors are shared code, so every other character (and Tommy with the switch off) keeps the old flat hand until the owner approves a squad-wide change.
- Outside the hands files, gated on the new hands or the layers test: third-person wrist pinned to the gun (js/tommyanim.js, js/main.js `pinArm`), bladed stance up to 41° (js/tphold.js), js/bodyrules.js `twistOf` takes the short way round (this one changes layered Tommy with the hands switch off too). tests/fparms.test.mjs and tests/anatomy.test.mjs were loosened for the under hold and the lone-finger check.
- Chief-of-staff check of the sheets: the hand is under the gun but lies open (fingers not curled round), and the new hand skin is pinker and smoother than his forearm. Sent back for round 3.
- 2.31.442 (2026-12-17): Griddy round 2 for Tommy. Poses much closer (lean, twist, arms down and uneven, heel reach). The out-beat arms stop about 30° below level because `clearArms` (js/tommyanim.js, his trunk profile) pushes them up, not a js/bodyrules.js rule. js/tommyanim.js `animPost` now normalises its eased turns (bigger turns squashed the shoulder skin). Round 3 sent: real beat timing, stance width, arms, hands. Owner hasn't judged it yet.
- 2.31.443 (2026-12-17): Griddy round 3 for Tommy: the dancer's measured beat times instead of a metronome (same 182-frame loop, id and sync). An emote can now ask for arm room against his own trunk for its frames only (`rag.armRoom`, 5 cm upper arm / 2 cm forearm; read by `clearArms` and the body-rules check); chief-of-staff looked at front and rear close-ups and saw no arm through the shirts. Stopped iterating here: sent to the owner for a verdict.
- 2.31.444 (2026-12-17): hands round 3. Fitted fore-end grip (test fails on .441), skin tone and grain taken from his own forearm picture. js/bodyrules.js `twistOf` (short way round) changed the forearm roll on some frames of 6 of layered Tommy's 20 animations with the hands switch off (Griddy, 6-7, ball, older, help, ball throw); the four layer tests pass. tests/fparms.test.mjs now allows a 66° elbow-line bend for this hold only. Chief-of-staff check: left hand good; the RIGHT hand's borrowed grain looks blotchy and its wrist has a warm band, so round 4 was sent.
- 2.31.445 (2026-12-18): hands round 4. Right-hand blotches came from matching tone to the scan's blurred wrist stretch; tone now comes from the forearm picture just above the cut and the right hand uses the left forearm's grain. Pistol cup refitted (`cupGrip`) but chief-of-staff check found it looser-looking than .444 in third person; round 5 sent for the pistol only, plus tracing the switch-on `snd` flake.

- 2026-12-18: Tommy hands round 5 released (2.31.446, 7ec58af4), still behind `rs_tommyhands`. Pistol: two-handed hold, joints closing one at a time from the knuckle; the third-person long straight fingers came from reading the firing hand's knuckles off the wrong bone between frames. Chief of staff checked `sheet_pistol_eight_views.png`: clearly better than .445, hand still reads large and the far finger joints are straight. Hands rounds paused here for the owner's verdict.

- 2026-12-19 (owner): "Griddy is okay, update hands for everyone now and the grips too. Improve grips still for some guns the hands float still near it... Also make other changes like the walk improvements too for everyone." So: Tommy's Griddy approved and goes to every character; new hands for all 14 others, live; shared gun anchors may change (left hand under, pistol grip) for everyone; floating grips to be audited gun by gun; anim2 (2.31.433) for the whole squad. NOT covered by this (chief of staff's reading): the layered body/shirt model for the squad, and switching layered Tommy on: the owner has not given a verdict on Tommy's shape (.438). Three agents, one each: grips, squad hands build, animation.

- 2026-12-19 (owner): confirmed "walk improvements" means the animation work, not the shirt layers. Later the same day: "Pause for now and show me where you're up to." All three agents stopped; their unfinished work committed to backup branches claude/wip-grips, claude/wip-squadanim, claude/wip-squadhands (not released; delete once the work lands on the live branch). Don't restart them without the owner's word.

- 2026-12-21 (owner): 72 Tripo item models + 83 reference images arrived (via GitHub web upload to branch claude/incoming-items; the PC folder share couldn't copy files: no git on the PC). Owner's calls: the game DRAWS the labels for cans, bottles, beer mats and pints (one base per shape, many variations); keep only the big-leaf orange; 'glazed donut' is the iced finger (icedbun); 'Cautby' is the chocolate bar's own reference (keep its wrapper, no Cadbury swap); 'jubel beer cap' is the beer mat. Models: Opus for the label system + batch 1 and the recipe, Sonnet for later batches. Chief of staff: set a model on every agent from now on (the earlier squad agents ran on the session's strongest model by default).

- 2026-12-21: item batch 1 released as 2.31.448 behind rs_newitems (the Opus agent's report; proof in the chief of staff's scratchpad items/proof_b1). Owner not yet asked to approve it.
- 2026-12-21 (owner, after seeing batch 1): labels on cans, bottles, mats and pints must come FROM THE REFERENCE IMAGES (each model's own Tripo texture where it has one; otherwise the reference picture projected onto the shared base shape), NOT drawn by the game. Supersedes the same day's 'game draws labels'. Same agent (Opus) is redoing them, plus the batch 1 rough edges.
- 2026-12-21: 2.31.449 released behind rs_newitems: labels from the reference pictures, mats flat on tables with drinks standing on them (owner's ask), tested. Owner not yet asked to approve.
- 2026-12-21 (owner): the optimisation and crash overhaul is STARTED (the owner's master brief: loads under 7 s cold and warm, 60 fps modern iPhone / 30 older, 10-player rooms, 60 min without a crash, no quality cuts, measured before/after, honest about emulation vs real phones). Work goes on its own branch `claude/perf-overhaul`; nothing reaches the live branch (= production) without the owner's OK. Round 1 = one Fable agent: map the load path, baseline every place/mode, a dev perf dashboard and an iPhone diagnostic report the owner can export. Then up to 3 area agents (loading, crashes/memory/mobile, multiplayer). Load tests only against a LOCAL copy of the worker, never the live one. Item batch 1 approval still unanswered.
- 2026-12-21 (owner): item batch 1 (2.31.449) APPROVED ("looked good"). The new item models go into the optimisation testing (baseline with rs_newitems off and on); the remaining ~52 items follow once round 1's baseline is done (benchmarks need a quiet machine), built to the pipeline's cost advice from docs/perf/baseline.md.
- 2026-12-21 (owner): the optimisation overhaul runs on Opus 5.6, not Fable ("Use 5.6 opus for this"). The Fable agent was stopped part-way; its unfinished work is 0b8f8c44 on `claude/perf-overhaul`, carried on by a new agent in the same worktree.
- 2026-12-21 (owner): fix the shoulders, Chloe first, shown before the other 14 are done. Same day: the underside of Chloe's arms must match the top (too red), Ben's sleeves must be the jacket's colour, Dylan's arms evened out. One agent, branch `claude/squad-shoulders`; nothing released until the pictures are checked.
- 2026-12-21 (owner, loading screens): fix every fault in the problems.md list EXCEPT the empty space on upright phones. DRAFTS FIRST, nothing in the game until approved: 2 images at 9:16 and 2 at 16:9 per place, the Oysterfleet first and on its own. Much more detail everywhere (neighbouring buildings, cars, bushes, roads, signs, sky) in the same style, with the map's own building still clearly the star; main buildings must look correct, like real buildings, with no random lines and no hard cut-off at the sides. Drafts live on `claude/loadscreen-drafts`.
- 2026-12-22 (owner, on the first Oysterfleet loading screen draft, day and dusk): loved it, "continue". The same agent finishes its people (hands, held food, arms, Tommy's height), then drafts Lewis's, Lidl, La Grande Portion and the bedroom in the same style. Still drafts only: putting them in the game needs the owner's OK. Updates to the owner: loading pages only, other jobs just when finished or needing a decision.
- 2026-12-22 (owner): no loading screen draft for the bedroom: it is off the map picker (2026-12-04, 2.31.186). Leave the bedroom out of all new map work and lists.
- 2026-12-22 (owner): the finished Oysterfleet loading screen draft "looks great"; add Lewis's BMW out the front in place of the red car, with a smashed window and glass on the floor. Plan: day and dusk both used in the game (asked; not answered yet).
- 2026-12-22 (owner, with a photo, reference only, never committed): Lewis's car is a dark metallic grey BMW 2 Series M Sport COUPE (two doors, L-shaped red tail lights, five double-spoke alloys, tan seats); draw it like that everywhere, never with the real number plate. On the Oysterfleet loading screen it goes exactly where the red car was. (The 3D one in the garden level has not been compared with the photo yet.)
- 2026-12-22 (owner, with photos, reference only, never committed): Lewis's dogs are (1) a small slim glossy black dog with floppy ears, white chest, white muzzle tip and a thin blaze; (2) a golden apricot curly cockapoo type with darker long floppy ears and a tweed collar with a gold bone tag. NOT a white clipped poodle. Right of Lewis's house: a strip of lawn, low concrete posts, an orange-brown shed joined by a red-brown gate to a white bungalow with a hipped brown roof, block-paved drive in front. Asked for on the loading screen; the 3D garden level and its dogs have not been compared with the photos.
- 2026-12-22 (owner): the dogs' breeds given earlier may have been wrong; base both dogs on the photos everywhere. They only exist as 2D drawings (js/howto.js dog(): the Lewis's House map card and the loading screen); there are no 3D dogs in the garden level. Swap dog() when the new loading screens go in.
- 2026-12-22 (owner): dog sizes: the black one is small with short legs; the golden curly one is slightly bigger, taller and lanky like a cockapoo (long slim legs, lean body). Applies to the 3D garden dogs too.
- 2026-12-22 (owner): the Lewis's House loading screen draft "looks good": his own house stays as drawn (no changes to match the photos). Only the dogs' sizes are still being redone.
- 2026-12-22 (owner): on the Lidl loading screen EVERYONE wears a full Lidl uniform that fits (their own clothes replaced, never a top laid over them), and the trolley holds food and groceries only (no guitar, paddle or other random things).
- 2026-12-22 (owner): all four new loading screens APPROVED for the game ("put all 4 into the game"); being built on `claude/loadscreen-live`, both times of day used. The 3D dogs are paused behind it (3-agent limit).
- 2026-12-22 (owner, going to sleep): "don't ask for my approval just action". Overnight: carry on through the approved queue and release finished, tested work the owner asked for (loading screens, red arms, shoulders, garden dogs) without waiting for a picture check; send the pictures anyway. NOT covered, so held for the morning: server deploys, deleting anything of the owner's, spending money, and putting the performance branch live (its brief says no live deploy without an explicit OK).
- 2026-12-22: optimisation round 1 is measured (claude/perf-overhaul 0aa40868, docs/perf/baseline.md; emulated, no real phone). Biggest costs: loads wait for all 14 squad models (53.5 MB, about 25 s of 39 to 53 s on simulated 4G); the pub is built from scratch each load (17 to 25 s here, lamp light 10.6 s of it); rigging the squad (about 6 s); in play, the garden's sun shadows (over half its triangles) and grip calculations in the first 15 s. The last place stayed in memory after leaving it (fixed on the branch, c036e908; a likely but unproven cause of phone crashes). The new item models cost about 52 to 89 MB more graphics memory, load times within the noise. Round 2 runs in that order; the branch goes live only with the owner's OK.
- 2026-12-22 (owner, "Yes"): put two finished fixes from claude/perf-overhaul live straight after the loading screens: the memory fix (c036e908, old maps kept in memory) and the faster pub lighting (571f9e34, 495fa9e5). The rest of that branch still waits for the owner's OK.
- 2026-12-22 (owner): "do memory lag fixes first". Order: the memory fix and the speed/lag fixes, then the new item models' first batch switched on for players (rs_newitems, OK'd to follow the memory fix), then the ~50 models left. Also asked today: the squad's portraits remade (2.31.452) and the map cards redrawn to match the new loading screens.
- 2026-12-22 (owner, iPad Safari, about 11:52): (1) the loading screen's picture must ALWAYS be there instantly; on their iPad it was a bare sky at ~45% (S&D, the Oysterfleet). Being changed to baked pictures fetched ahead, no drawing on the device during a load (claude/loadinstant). (2) Starts quicker now but "still can be quicker". (3) S&D's sound was very jittery, then muffled and "destroyed", effects and voices too: being fixed (claude/snd-audio). Shoulders pause after Ian's check; map cards follow the loading screen.
- 2026-12-22 (owner: "Yes sure"): squad streaming (fix 1: a game starts once the people it needs are in, the rest follow) goes live once its tests pass; no need to ask again. Fixes 2 (hands measured beforehand) and 4 (garden shadows) still need their own OK.
- 2026-12-22 (owner): the MENUS AND HOME SCREENS are being redone in another chat. This session leaves their layout and look alone (js/menu.js here only for release notes/version and the loading picture's fetch-ahead, claude/loadinstant). That work should come in as its own branch, with live merged into it first and no version bump.
- 2026-12-22 (owner): THE LOBBY: (1) what's said in an emote shows as a speech bubble above that person's head, never as the toast over the logo; (2) nobody can be a cartoon in the lobby: the CARTOON / 3D MODEL choice goes, everyone's their 3D model. This session combines claude/menus-redesign and puts it live (the owner asked), after the guest's crash on the second game is fixed (branch claude/menus-fixes).
- 2026-12-22 (owner): in the lobby, an emote's BIG objects (Ben's plane, Harry's van, any other) are drawn behind everybody, even with 10 people in; they never cover a person. What's in a hand stays with its person.
- 2026-12-22 (owner): THE LOBBY WITH A CROWD: up to 4 people as it is; from 5 the camera goes up and back (more top down, the whole building still in view), everyone's feet on the ground, people a bit smaller so they overlap less. Changing map gets an animation from one to the other. Five ways to pick a map asked for as an HTML draft only: build none until the owner picks.
- 2026-12-22 (owner): CHANGING MAP IN THE LOBBY: a round MAP button top left (under CHARACTER) opens a made-up town map; pick a place, a van drives there, and the street SLIDES from the old map to the new one, for guests too. Picked from five drafts. Comes in the lobby's second update, with the crowd view.
- 2026-12-22 (owner): the locker's face tiles: shoulders carry on to both edges, never a straight cut.
- 2026-12-22 (owner): SEARCH & DESTROY: picking a team and getting your kit must be INSTANT (it takes far too long and lags now). Branch claude/sndstart, ahead of the performance work's fixes 2 and 4.
- 2026-12-22 (owner): NO FREEZE AFTER PLAY, in any mode or in multiplayer ("it freezes for almost 10 seconds sometimes, but it should be instant"). This is the OK for the performance work's fix 2 (hands measured beforehand): it goes live once its tests pass and nothing looks different. Branch claude/playstart. Fix 4 (garden shadows) still needs its own OK.
- 2026-12-22 (owner): THE CROWD VIEW (lobby, 5 people or more) APPROVED on the fifth draft: seen from a HIGHER camera (about 4.3m up, looking down about 20 degrees), front row low in the picture just above PLAY, the rows behind well up the path so nearly all of everyone shows; the building whole and filling the width; people as big as that allows (front about 500px in a 1170x2532 picture); name tags touch nothing. Up to 4 people: the view stays as it is. Pictures on claude/lobbyhigh; part of the lobby's second update.
- 2026-12-22 (owner): wants crash reports read by Claude without doing anything by hand; approved a server update for it ("Update the server"). Deployed 22:18 UTC: the 2026-12-07 code plus one line, `/crashes` also takes the key in the header `x-crash-key` (server/README.md). The owner saves the key as a network secret (host ronnie-mp12.ronnie-sim.workers.dev). Then: read `curl https://ronnie-mp12.ronnie-sim.workers.dev/crashes?json=1` before and after each release, and first whenever a crash is mentioned. The key works (22:32 UTC). No daily check: the owner wants them read only when they ask, and around updates. Player stats is still not deployed.
- 2026-12-22 (owner): new character JOE (id `joe`): Aidan O's and Connor's little brother, Irish, Liverpool, ex-Scout, Morrisons worker, famous for a terrible worm. Over 18; same height as Tommy (1.68). 3D and 2D versions; emotes: the worm, Liverpool, Scouts, Morrisons. More than 3 agents allowed for this job. Pictures to the owner before release.
- 2026-12-23: Joe (16th character, Aidan O's and Connor's little brother) approved from the pub pictures: "Joe looks good to go". He goes live after the crash fix (2.31.461) and before the new menus. Over 18, the same height as Tommy (1.68). The server's `FACES` got `'joe'` the same day with the owner's go (server/README.md).
- 2026-12-22: Joe joins the squad (Aidan and Connor's little brother, Irish, Liverpool fan, ex-scout, works at Morrisons, terrible worm; adult, Tommy's height). No You'll Never Walk Alone in any form.
- 2026-12-23: the new home screen, menus and lobby go on the normal link (2.31.463), pushed on the owner's word before its last tests ended. Updates go to the normal link; the workers test link isn't touched unless the owner asks.
- 2026-12-22: crash reports are read only when the owner asks and around updates. Sound still needs the first tap: left as it is.
- 2026-12-23: all the new item models are to go into the game (old/new pictures first).
- 2026-12-23: the new food models stay as they're made: the old drawn ones' extras (broccoli's face, cherry, dip pot, banana sticker, crisp flavours, PIZZA print, Cadbury label) aren't put back.
- 2026-12-23: Joe is on the Oysterfleet loading screen at random: each load shows either Tommy or Joe in the same spot.
- 2026-12-23: the light plan (light, smooth, quick to test, no visible quality loss; milestone 1, then the final goal). Quality beats targets. Side branch first, live only on the owner's word.
- 2026-12-24: jobs 1 to 3 of the light plan put live on the owner's word (2.31.486), before the iPhone check the plan asked for. "Just make it to 1 million triangles": job 4 goes straight through all its steps.
- 2026-12-24: everything finished goes into one game on the main link (2.31.486): the light plan's jobs 1 to 3, Imposter's fixes, matching item numbers, the idles fix, and the new objects on for everyone (`?newitems=0` is the old ones).
- 2026-12-24: a new model never shows its old one first, and is never bigger than it was: an item waits unseen till its model's in (`Item.waiting`), a match's starting food loads behind the loading screen (`newitems.js preload(place, foods)`), the title's Ronnie keeps his food its own size (`Item.onModel`). tests/items checks the title.
- 2026-12-24: two real games in one room on ONE GitHub machine is not a fair speed test: no graphics chip, two games drawn by one processor (6 to 8 minutes to get in; a single game there loads in under one). Use one real game with fake players (`fakeplayers`, FAKES=) for speed; two real games for what they say to each other.
- 2026-12-24: every kind of item in the game (63) has a new model; still the old ones: 5 of the 6 spirit bottles, vinegar, salt and pepper, and 8 of the 9 magazines (the 70 models made are all in).
- 2026-12-24 (owner): "Update whatever is needed", to my asking whether to update the game server for the online 5-a-side scores board. Put up 19:21 UTC (server/README.md); the update after this one needs asking for again.
- 2026-12-27 (owner): "I want rocket salad to be called rocket league instead". The car game is ROCKET LEAGUE everywhere on screen from 2.31.530. Files, saved settings and the mode's id stay `salad`. Only the name: our own lettering, cars, art and sounds, never the real logo. (This replaces the earlier rule of not using the name.) The arena is still THE SALAD BOWL.
- 2026-12-27 (owner): "The camera also jolts when you hit the ball too, stop this." Third no-jolts request in a day (flips, countdown, hits): NOTHING in ordinary play may jolt the car game's camera. `tests/saladcam.test.mjs` holds it to that.
- 2026-12-27 (owner): "I need 5 a side and rocket league to be in the same style loading screen as the other loading screens in detail." Drawn again on the other four's kit (js/loadscene/cage.js, bowl.js).
- 2026-12-28 (owner: "Yes 5 to 8 can be done please"): to use less: helpers that load only the tools they need (`.claude/agents/`), a short page for each mode (`docs/modes/`), ONE BIGGER UPDATE A DAY with one set of checks, and the biggest code files split. Also started: cheaper models for simple jobs, fewer screenshots.
- 2026-12-28 (owner): outfits: "8 ideas per person I mean not the same for everyone, but add these 40 after in a separate tab".
- 2026-12-28 (owner): "Yes" to the one server update for ROCKET LEAGUE's boards and matches on your own (deployed 05:16 UTC). Any other server change: ask again.
- 2026-12-28 (owner): "Yes" to the one server update that keeps the 5-a-side kit with the username (deployed 10:55 UTC). Any other server change: ask again.
- 2026-12-28 (owner): "yes update gun game": the one server update for GUN GAME's boards (deployed 15:31 UTC). Any other server change: ask again.
- 2026-12-28 (owner): "Voice the 7 lines". Six made (149 characters, Brian, eleven_v3); the seventh, GUN GAME. EAT EVERYTHING, is never shown, so it wasn't. Any more clips: ask again.
- 2026-12-28 (owner): "I don't need a VR part": no VR checks at all, not even a short one. Leave the headset's code as it is.
- 2026-12-28 (owner): "some parts of it make it look cheap", then "Could we have an artifact or website that shows the menus for each mode/menu etc, and then we can draft example ones next to it? This should be quick and not use much usage". The page: https://claude.ai/artifact/X26AjWUm9mAYJQUySaGBrv (slug f319169d-c590-4946-9bd4-4c65b5c7313f, what they mark is in its `menus` collection: on, pick, note). They say "menus done". Draft 2 or 3 versions of each one marked, put them beside it, and change the game only for what's picked. How it's made: `tools/menus/README.md`. What looks cheapest (my view, on the page): once you're in a game the lettering is plain Arial, the lobby's is Archivo Black and Barlow; the opening words cover what somebody's saying (Free Roam, Run the Pub, Supermarket Sweep).
- 2026-12-28: **New menus keep the game's own colours, fonts and Fortnite-style lobby look: only the layouts change** (owner). Turned down: one layout in five colour themes, and five whole new ideas (pub table, town map, phone, film posters, fighting game). Shown next: 1 big character, 2 tiles, 3 side menu, 4 swipe cards, 5 drawer (`tools/menus/layouts.mjs`: home, games, character, paused); all 44 screens once they say which.
- 2026-12-28 (owner): drafts for every menu: "they dont all need changing so much ... New A and New B versions were good but didn't change too much". So A and B stay close to today's and C to E change more; the locker keeps the whole person with everybody underneath, only better looking. Pop-ups too ("deaths in s and d and goals in 5 a side and rocket league etc"): "very simple with only a detail or two".
- 2026-12-28 (owner): cars are shown "in an actual garage so you can move the car around", and two fingers zoom on guns in the locker, garage and gun pages. To be built in the game, not only drafted.
- 2026-12-29 (owner): every menu and pop-up picked on the menus page, with changes: `requests-2026-12-29-menus.md`. Time of day comes out of settings and the pause menu. Games end on "you won" or "you lost", nothing cleverer.
- 2026-12-29 (owner): the new menus go live all at once, not in parts. So sections 1 to 7 of `requests-2026-12-29-menus.md` gather on `claude/salad` as one release; anything urgent goes out from the live commit instead.
