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

## Small follow-ups (2026-12-04)
- Imposter end card: the paperclip overlaps "THE IMPOSTER WAS:". The thrown-out film is dark and a parked car can hide the body.
- tests/hudlayout: S&D ammo text over the site markers (also on older code). tests/buttons: the Prop Hunt check fails (also on older code). tests/fakeplayers: the last step (an update reload) lands on the title — check against older code.
- Size 10 door walk-through only tested in the pub (not the restaurant, Lidl, Lewis's).
- TVs not checked in the Quest or on Lewis's two tellies.
- Tommy's scan: shoulders a bit square, gaps between fingers; not seen seated, in Date Night, as the boss or in his other emotes.
- The new outsides (Lidl, Lewis's front, Oysterfleet sign) don't change with night/rain; Lidl's windows lost their weather.
- Recorded reloads: some clips shorter than the reload, so the end is silent. Decoded sounds are never unloaded.
- S&D solo test: rerun once on a quiet machine.
See also [open.md](open.md) for questions waiting on the owner.
